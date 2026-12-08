import { after, before, beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { criarApp } from '../src/app.js';
import { Utilizador } from '../src/modulos/utilizadores/modelo.js';
import { TokenRecuperacao } from '../src/modulos/auth/modeloTokenRecuperacao.js';
import { criarAdministradora } from '../src/modulos/utilizadores/servico.js';
import { criarServicoEmail } from '../src/servicos/email.js';
import { emitirToken } from '../src/utilitarios/tokens.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';

const config = configTeste();
const emails = [];
const servicoEmail = { enviar: async (mensagem) => void emails.push(mensagem) };
let app;

const DADOS = {
  nome: 'Maria Domingos',
  email: 'Maria@Exemplo.ao',
  telefone: '923 456 789',
  palavraPasse: 'cha-de-caxinde-42',
  aceitaPrivacidade: true,
};

const registar = (dados = {}) =>
  request(app)
    .post('/api/auth/registo')
    .send({ ...DADOS, ...dados });
const entrar = (email, palavraPasse) =>
  request(app).post('/api/auth/entrar').send({ email, palavraPasse });
const comToken = (pedido, token) => pedido.set('Authorization', `Bearer ${token}`);

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  emails.length = 0;
  // App nova a cada teste: contadores dos limites a zero.
  app = criarApp(config, { servicoEmail });
});

describe('POST /api/auth/registo', () => {
  test('201 com token e utilizador; e-mail em minúsculas e telefone em E.164', async () => {
    const resposta = await registar();
    assert.equal(resposta.status, 201);
    const { token, utilizador } = resposta.body.dados;
    assert.equal(typeof token, 'string');
    assert.deepEqual(Object.keys(utilizador).sort(), [
      'criadoEm',
      'email',
      'id',
      'nome',
      'papel',
      'telefone',
    ]);
    assert.equal(utilizador.email, 'maria@exemplo.ao');
    assert.equal(utilizador.telefone, '+244923456789');
    assert.equal(utilizador.papel, 'aluno');

    const guardado = await Utilizador.findById(utilizador.id).select('+hashPalavraPasse').lean();
    assert.match(guardado.hashPalavraPasse, /^\$2b\$/);
    assert.ok(guardado.privacidadeAceiteEm instanceof Date);
  });

  test('o campo "papel" é rejeitado (nunca se cria admin pelo registo)', async () => {
    const resposta = await registar({ papel: 'admin' });
    assert.equal(resposta.status, 400);
    assert.equal(resposta.body.erro.codigo, 'VALIDACAO');
    assert.equal(await Utilizador.countDocuments(), 0);
  });

  test('400 com detalhes: palavra-passe comum, curta, sem aceitar a privacidade', async () => {
    for (const [alteracao, campo] of [
      [{ palavraPasse: 'password1' }, 'palavraPasse'],
      [{ palavraPasse: 'QwertyUiop' }, 'palavraPasse'],
      [{ palavraPasse: 'Angola2026' }, 'palavraPasse'],
      [{ palavraPasse: 'curta' }, 'palavraPasse'],
      [{ palavraPasse: 'x'.repeat(73) }, 'palavraPasse'],
      [{ aceitaPrivacidade: false }, 'aceitaPrivacidade'],
      [{ telefone: '12' }, 'telefone'],
      [{ email: 'nao-e-email' }, 'email'],
    ]) {
      // Contadores novos: tentativas falhadas também contam para o limite de 5 por hora.
      app = criarApp(config, { servicoEmail });
      const resposta = await registar(alteracao);
      assert.equal(resposta.status, 400, JSON.stringify(alteracao));
      assert.ok(
        resposta.body.erro.detalhes.some((detalhe) => detalhe.campo === campo),
        JSON.stringify(resposta.body.erro.detalhes),
      );
    }
  });

  test('409 EMAIL_JA_REGISTADO (sem distinguir maiúsculas)', async () => {
    await registar().expect(201);
    const resposta = await registar({ email: 'MARIA@exemplo.ao' });
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'EMAIL_JA_REGISTADO');
  });

  test('429 depois de 5 registos por hora do mesmo IP', async () => {
    for (let i = 0; i < 5; i++) await registar({ email: `p${i}@exemplo.ao` }).expect(201);
    const resposta = await registar({ email: 'p6@exemplo.ao' });
    assert.equal(resposta.status, 429);
    assert.ok(resposta.headers['retry-after']);
  });
});

describe('POST /api/auth/entrar', () => {
  test('200 com token; atualiza ultimoAcessoEm', async () => {
    await registar().expect(201);
    const resposta = await entrar('maria@exemplo.ao', DADOS.palavraPasse);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.utilizador.email, 'maria@exemplo.ao');
    const guardado = await Utilizador.findOne({ email: 'maria@exemplo.ao' }).lean();
    assert.ok(guardado.ultimoAcessoEm instanceof Date);
  });

  test('401 genérico igual para e-mail inexistente e palavra-passe errada', async () => {
    await registar().expect(201);
    const errada = await entrar('maria@exemplo.ao', 'outra-coisa-qualquer');
    const inexistente = await entrar('ninguem@exemplo.ao', 'outra-coisa-qualquer');
    for (const resposta of [errada, inexistente]) {
      assert.equal(resposta.status, 401);
      assert.equal(resposta.body.erro.codigo, 'CREDENCIAIS_INVALIDAS');
      assert.equal(resposta.body.erro.mensagem, 'E-mail ou palavra-passe incorretos.');
    }
  });

  test('e-mail inexistente também passa pelo bcrypt (tempo semelhante)', async () => {
    const comparar = mock.method(bcrypt, 'compare');
    try {
      await entrar('ninguem@exemplo.ao', 'outra-coisa-qualquer');
      assert.equal(comparar.mock.callCount(), 1);
    } finally {
      comparar.mock.restore();
    }
  });

  test('403 CONTA_DESATIVADA só com a palavra-passe certa', async () => {
    await registar().expect(201);
    await Utilizador.updateOne({ email: 'maria@exemplo.ao' }, { ativo: false });
    assert.equal((await entrar('maria@exemplo.ao', 'errada-errada')).status, 401);
    const resposta = await entrar('maria@exemplo.ao', DADOS.palavraPasse);
    assert.equal(resposta.status, 403);
    assert.equal(resposta.body.erro.codigo, 'CONTA_DESATIVADA');
  });

  test('operadores no e-mail não passam (injeção de consulta)', async () => {
    await registar().expect(201);
    const resposta = await request(app)
      .post('/api/auth/entrar')
      .send({ email: { $ne: null }, palavraPasse: DADOS.palavraPasse });
    assert.equal(resposta.status, 400);
  });

  test('429 depois de 10 tentativas por IP e e-mail em 15 min', async () => {
    for (let i = 0; i < 10; i++) await entrar('maria@exemplo.ao', 'errada-errada').expect(401);
    assert.equal((await entrar('maria@exemplo.ao', 'errada-errada')).status, 429);
    // Outro e-mail do mesmo IP tem o seu próprio contador.
    assert.equal((await entrar('outra@exemplo.ao', 'errada-errada')).status, 401);
  });
});

describe('sessão (autenticacao)', () => {
  let token;
  let id;
  beforeEach(async () => {
    const resposta = await registar().expect(201);
    ({ token } = resposta.body.dados);
    id = resposta.body.dados.utilizador.id;
  });

  test('GET /api/auth/eu com token válido', async () => {
    const resposta = await comToken(request(app).get('/api/auth/eu'), token);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.id, id);
  });

  test('401 sem token, token adulterado, expirado, outro segredo ou outro algoritmo', async () => {
    const segredo = config.JWT_SECRET;
    const opcoes = { subject: id, issuer: 'vanuza-cursos-api', audience: 'vanuza-cursos-web' };
    const invalidos = [
      null,
      `${token}x`,
      jwt.sign({ v: 0 }, segredo, { ...opcoes, expiresIn: -10 }),
      jwt.sign({ v: 0 }, 'outro-segredo-com-mais-de-32-caracteres!!', opcoes),
      jwt.sign({ v: 0 }, segredo, { ...opcoes, audience: 'outra-app' }),
      jwt.sign({ v: 0 }, segredo, { ...opcoes, algorithm: 'HS512' }),
      jwt.sign({ v: 0 }, null, { ...opcoes, algorithm: 'none' }),
    ];
    for (const invalido of invalidos) {
      const pedido = request(app).get('/api/auth/eu');
      const resposta = await (invalido ? comToken(pedido, invalido) : pedido);
      assert.equal(resposta.status, 401, String(invalido));
      assert.equal(resposta.body.erro.codigo, 'NAO_AUTENTICADO');
    }
  });

  test('401 com conta desativada ou versão antiga do token', async () => {
    await Utilizador.updateOne({ _id: id }, { $inc: { versaoToken: 1 } });
    assert.equal((await comToken(request(app).get('/api/auth/eu'), token)).status, 401);

    const novo = emitirToken({ id, versaoToken: 1 }, config);
    assert.equal((await comToken(request(app).get('/api/auth/eu'), novo)).status, 200);
    await Utilizador.updateOne({ _id: id }, { ativo: false });
    assert.equal((await comToken(request(app).get('/api/auth/eu'), novo)).status, 401);
  });

  test('aluno em /api/admin → 403; sem sessão → 401; admin passa', async () => {
    assert.equal((await request(app).get('/api/admin/painel')).status, 401);
    const aluno = await comToken(request(app).get('/api/admin/painel'), token);
    assert.equal(aluno.status, 403);
    assert.equal(aluno.body.erro.codigo, 'SEM_PERMISSAO');

    // O papel vem da base de dados, não do token.
    await Utilizador.updateOne({ _id: id }, { papel: 'admin' });
    const admin = await comToken(request(app).get('/api/admin/painel'), token);
    assert.equal(admin.status, 404); // rota ainda não existe (F5), mas passou a autorização
  });
});

describe('/api/eu: perfil, palavra-passe e sessões', () => {
  let token;
  beforeEach(async () => {
    ({ token } = (await registar().expect(201)).body.dados);
  });

  test('PATCH /perfil altera nome e telefone; rejeita e-mail e papel', async () => {
    const resposta = await comToken(request(app).patch('/api/eu/perfil'), token).send({
      nome: 'Maria D.',
      telefone: '+351 912 345 678',
    });
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.nome, 'Maria D.');
    assert.equal(resposta.body.dados.telefone, '+351912345678');

    for (const corpo of [{ email: 'x@exemplo.ao' }, { papel: 'admin' }, {}]) {
      const recusado = await comToken(request(app).patch('/api/eu/perfil'), token).send(corpo);
      assert.equal(recusado.status, 400, JSON.stringify(corpo));
    }
    const guardado = await Utilizador.findOne({ email: 'maria@exemplo.ao' }).lean();
    assert.equal(guardado.papel, 'aluno');
  });

  test('PUT /palavra-passe: token antigo deixa de funcionar e o novo funciona', async () => {
    const errada = await comToken(request(app).put('/api/eu/palavra-passe'), token).send({
      palavraPasseAtual: 'nao-e-esta',
      novaPalavraPasse: 'funge-com-calulu-7',
    });
    assert.equal(errada.status, 401);
    assert.equal(errada.body.erro.codigo, 'CREDENCIAIS_INVALIDAS');

    const resposta = await comToken(request(app).put('/api/eu/palavra-passe'), token).send({
      palavraPasseAtual: DADOS.palavraPasse,
      novaPalavraPasse: 'funge-com-calulu-7',
    });
    assert.equal(resposta.status, 200);
    const novo = resposta.body.dados.token;

    assert.equal((await comToken(request(app).get('/api/auth/eu'), token)).status, 401);
    assert.equal((await comToken(request(app).get('/api/auth/eu'), novo)).status, 200);
    assert.equal((await entrar('maria@exemplo.ao', 'funge-com-calulu-7')).status, 200);
    assert.equal((await entrar('maria@exemplo.ao', DADOS.palavraPasse)).status, 401);
  });

  test('POST /sair-todas invalida o token atual', async () => {
    assert.equal((await comToken(request(app).post('/api/eu/sair-todas'), token)).status, 204);
    assert.equal((await comToken(request(app).get('/api/auth/eu'), token)).status, 401);
  });
});

describe('recuperar e redefinir a palavra-passe', () => {
  const recuperar = (email) => request(app).post('/api/auth/recuperar').send({ email });
  const tokenDoEmail = () => /token=([A-Za-z0-9_-]+)/.exec(emails.at(-1).texto)[1];

  test('202 igual exista ou não a conta; só envia e-mail se existir', async () => {
    await registar().expect(201);
    const existe = await recuperar('maria@exemplo.ao');
    const naoExiste = await recuperar('ninguem@exemplo.ao');
    assert.equal(existe.status, 202);
    assert.deepEqual(existe.body, naoExiste.body);
    assert.equal(emails.length, 1);
    assert.match(
      emails[0].texto,
      /https:\/\/exemplo\.github\.io\/vanuza-cursos\/redefinir\?token=/,
    );

    // O token só é guardado como SHA-256.
    const guardado = await TokenRecuperacao.findOne().lean();
    const token = tokenDoEmail();
    assert.equal(guardado.hashToken, createHash('sha256').update(token).digest('hex'));
    assert.ok(guardado.expiraEm - Date.now() <= 60 * 60 * 1000);
  });

  test('um pedido novo apaga os tokens anteriores', async () => {
    await registar().expect(201);
    await recuperar('maria@exemplo.ao').expect(202);
    const primeiro = tokenDoEmail();
    await recuperar('maria@exemplo.ao').expect(202);
    assert.equal(await TokenRecuperacao.countDocuments(), 1);
    const resposta = await request(app)
      .post('/api/auth/redefinir')
      .send({ token: primeiro, palavraPasse: 'mufete-na-ilha-9' });
    assert.equal(resposta.status, 400);
    assert.equal(resposta.body.erro.codigo, 'TOKEN_INVALIDO');
  });

  test('redefinir: 204, termina as sessões e o token só serve uma vez', async () => {
    const { token: sessao } = (await registar().expect(201)).body.dados;
    await recuperar('maria@exemplo.ao').expect(202);
    const token = tokenDoEmail();

    const redefinir = () =>
      request(app).post('/api/auth/redefinir').send({ token, palavraPasse: 'mufete-na-ilha-9' });
    assert.equal((await redefinir()).status, 204);
    assert.equal((await redefinir()).status, 400);

    assert.equal((await comToken(request(app).get('/api/auth/eu'), sessao)).status, 401);
    assert.equal((await entrar('maria@exemplo.ao', 'mufete-na-ilha-9')).status, 200);
  });

  test('token expirado → 400 TOKEN_INVALIDO', async () => {
    await registar().expect(201);
    await recuperar('maria@exemplo.ao').expect(202);
    await TokenRecuperacao.updateMany({}, { expiraEm: new Date(Date.now() - 1000) });
    const resposta = await request(app)
      .post('/api/auth/redefinir')
      .send({ token: tokenDoEmail(), palavraPasse: 'mufete-na-ilha-9' });
    assert.equal(resposta.status, 400);
    assert.equal(resposta.body.erro.codigo, 'TOKEN_INVALIDO');
  });

  test('Brevo em baixo não muda a resposta', async () => {
    const fetchOriginal = globalThis.fetch;
    const fetchFalso = mock.fn(async () => {
      throw new TypeError('fetch failed');
    });
    globalThis.fetch = fetchFalso;
    try {
      const appBrevo = criarApp(config, {
        servicoEmail: criarServicoEmail({
          ...config,
          BREVO_API_KEY: 'chave-falsa-de-teste',
          EMAIL_REMETENTE: 'remetente@exemplo.ao',
        }),
      });
      await request(appBrevo).post('/api/auth/registo').send(DADOS).expect(201);
      const resposta = await request(appBrevo)
        .post('/api/auth/recuperar')
        .send({ email: 'maria@exemplo.ao' });
      assert.equal(resposta.status, 202);
      assert.equal(fetchFalso.mock.callCount(), 1);
      const [url, opcoes] = fetchFalso.mock.calls[0].arguments;
      assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
      assert.equal(opcoes.headers['api-key'], 'chave-falsa-de-teste');
      assert.ok(opcoes.signal);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  test('429: 3 pedidos por hora para o mesmo e-mail', async () => {
    for (let i = 0; i < 3; i++) await recuperar('maria@exemplo.ao').expect(202);
    assert.equal((await recuperar('maria@exemplo.ao')).status, 429);
  });
});

describe('criarAdministradora (npm run criar-admin)', () => {
  test('cria com papel admin e recusa e-mail existente', async () => {
    const admin = await criarAdministradora({
      nome: 'Vanuza',
      email: 'Admin@Exemplo.ao',
      telefone: '+244 900 000 001',
      palavraPasse: 'protocolo-elegante-1',
    });
    assert.equal(admin.papel, 'admin');
    assert.equal(admin.email, 'admin@exemplo.ao');
    await assert.rejects(
      criarAdministradora({
        nome: 'Outra',
        email: 'admin@exemplo.ao',
        telefone: '+244900000002',
        palavraPasse: 'protocolo-elegante-2',
      }),
      (erro) => erro.codigo === 'EMAIL_JA_REGISTADO',
    );
  });

  test('a administradora entra e passa a autorização de /api/admin', async () => {
    await criarAdministradora({
      nome: 'Vanuza',
      email: 'admin@exemplo.ao',
      telefone: '+244900000001',
      palavraPasse: 'protocolo-elegante-1',
    });
    const { token } = (await entrar('admin@exemplo.ao', 'protocolo-elegante-1')).body.dados;
    assert.equal((await comToken(request(app).get('/api/admin/painel'), token)).status, 404);
  });
});

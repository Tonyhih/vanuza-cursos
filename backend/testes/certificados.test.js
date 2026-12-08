import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Curso } from '../src/modulos/cursos/modelo.js';
import { Inscricao, PROGRESSO_INICIAL } from '../src/modulos/inscricoes/modelo.js';
import {
  Certificado,
  REGEX_CODIGO,
  gerarCodigo,
  normalizarCodigo,
} from '../src/modulos/certificados/modelo.js';
import { emitirCertificado } from '../src/modulos/certificados/servico.js';
import { cargaHoraria, dataPorExtenso, gerarPdfCertificado } from '../src/servicos/pdf.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, limparColecoes, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
let app;
let admin;
let aluna;
let outra;
let curso;
let aulas;

const comToken = (pedido, sessao) => pedido.set('Authorization', `Bearer ${sessao.token}`);
const obter = (caminho, sessao = aluna) => comToken(request(app).get(caminho), sessao);
const marcar = (aulaId, sessao = aluna) =>
  comToken(request(app).put(`/api/eu/cursos/etiqueta-a-mesa/aulas/${aulaId}/concluida`), sessao);
const desmarcar = (aulaId, sessao = aluna) =>
  comToken(request(app).delete(`/api/eu/cursos/etiqueta-a-mesa/aulas/${aulaId}/concluida`), sessao);
const revogar = (codigo, corpo, sessao = admin) =>
  comToken(request(app).post(`/api/admin/certificados/${codigo}/revogar`), sessao).send(corpo);

/** Lê a resposta como Buffer (o PDF). */
const binario = (pedido) =>
  pedido.buffer(true).parse((resposta, devolver) => {
    const pedacos = [];
    resposta.on('data', (pedaco) => pedacos.push(pedaco));
    resposta.on('end', () => devolver(null, Buffer.concat(pedacos)));
  });

const aula = (titulo) => ({ titulo, idVideo: 'dQw4w9WgXcQ', duracaoMin: 45 });

function inscrever(sessao, dados = {}) {
  return Inscricao.create({
    alunoId: sessao.utilizador._id,
    cursoId: curso._id,
    origem: 'manual',
    concedidaPor: admin.utilizador._id,
    concedidaEm: new Date(),
    progresso: PROGRESSO_INICIAL,
    ...dados,
  });
}

/** Conclui o curso inteiro pela API e devolve a resposta da última aula. */
async function concluir(sessao = aluna) {
  let resposta;
  for (const id of aulas) resposta = await marcar(id, sessao);
  return resposta;
}

before(iniciarBdMemoria);
after(pararBdMemoria);
beforeEach(async () => {
  await limparColecoes();
  app = criarApp(config);
  admin = await criarSessao('admin', config);
  aluna = await criarSessao('aluno', config);
  outra = await criarSessao('aluno', config);
  curso = await Curso.create({
    titulo: 'Etiqueta à Mesa',
    slug: 'etiqueta-a-mesa',
    resumo: 'Regras práticas para refeições formais.',
    descricao: 'Um curso completo sobre como estar à mesa.',
    precoKz: 25000,
    estado: 'publicado',
    modulos: [{ titulo: 'Começar', aulas: [aula('Talheres'), aula('Copos')] }],
  });
  aulas = curso.modulos.flatMap((m) => m.aulas).map((a) => String(a._id));
});

describe('Códigos', () => {
  test('formato VC-XXXX-XXXX em Crockford base32, aleatório', () => {
    const codigos = new Set(Array.from({ length: 200 }, gerarCodigo));
    assert.equal(codigos.size, 200);
    for (const codigo of codigos) assert.match(codigo, REGEX_CODIGO);
  });

  test('normaliza o que a pessoa escreveu', () => {
    assert.equal(normalizarCodigo('vc 7k3m 9p2q'), 'VC-7K3M-9P2Q');
    assert.equal(normalizarCodigo('7K3M9P2Q'), 'VC-7K3M-9P2Q');
    assert.equal(normalizarCodigo('VC-7K3M-9PO2'), 'VC-7K3M-9P02');
    assert.equal(normalizarCodigo('VC-7K3M-9P2'), null);
    assert.equal(normalizarCodigo('VC-7K3M-9P2U'), null);
    assert.equal(normalizarCodigo(''), null);
  });

  test('carga horária e data por extenso', () => {
    assert.equal(cargaHoraria(90), '1 hora e 30 minutos');
    assert.equal(cargaHoraria(360), '6 horas');
    assert.equal(cargaHoraria(45), '45 minutos');
    assert.equal(cargaHoraria(0), '0 minutos');
    // 23h30 UTC de 31/12 já é 1 de janeiro em Luanda.
    assert.equal(dataPorExtenso('2026-12-31T23:30:00Z'), '1 de janeiro de 2027');
  });
});

describe('Emissão', () => {
  test('ao concluir a última aula emite o certificado, uma só vez, com as fotografias', async () => {
    await inscrever(aluna);
    const primeira = await marcar(aulas[0]);
    assert.equal(primeira.body.dados.certificado, null);

    const ultima = await marcar(aulas[1]);
    assert.equal(ultima.status, 200);
    assert.equal(ultima.body.dados.progresso.percentagem, 100);
    const { codigo } = ultima.body.dados.certificado;
    assert.match(codigo, REGEX_CODIGO);

    // Marcar de novo devolve o mesmo; desmarcar não revoga.
    assert.equal((await marcar(aulas[1])).body.dados.certificado.codigo, codigo);
    const desmarcada = await desmarcar(aulas[1]);
    assert.equal(desmarcada.body.dados.certificado, undefined);
    assert.equal((await marcar(aulas[1])).body.dados.certificado.codigo, codigo);
    assert.equal(await Certificado.countDocuments(), 1);

    const certificado = await Certificado.findOne({ codigo }).lean();
    assert.equal(certificado.nomeAluno, 'Aluna Teste');
    assert.equal(certificado.tituloCurso, 'Etiqueta à Mesa');
    assert.equal(certificado.cargaHorariaMin, 90);
    assert.equal(certificado.revogado, false);

    // Mudar o curso depois não muda o certificado.
    await Curso.updateOne({ _id: curso._id }, { $set: { titulo: 'Outro título' } });
    const lista = await obter('/api/eu/certificados');
    assert.equal(lista.body.dados[0].tituloCurso, 'Etiqueta à Mesa');
  });

  test('pedidos simultâneos emitem um só certificado', async () => {
    await inscrever(aluna);
    const emissoes = await Promise.all(
      Array.from({ length: 6 }, () =>
        emitirCertificado({ alunoId: aluna.utilizador._id, curso, concluidoEm: new Date() }),
      ),
    );
    assert.equal(new Set(emissoes.map((c) => c.codigo)).size, 1);
    assert.equal(await Certificado.countDocuments(), 1);
  });

  test('a última aula marcada duas vezes ao mesmo tempo: um só certificado', async () => {
    await inscrever(aluna);
    await marcar(aulas[0]);
    const respostas = await Promise.all([marcar(aulas[1]), marcar(aulas[1])]);
    for (const resposta of respostas) assert.equal(resposta.status, 200);
    assert.equal(
      respostas[0].body.dados.certificado.codigo,
      respostas[1].body.dados.certificado.codigo,
    );
    assert.equal(await Certificado.countDocuments(), 1);
  });

  test('quem já tinha concluído recebe o certificado ao abrir "Os meus cursos"', async () => {
    const concluidoEm = new Date('2026-11-20T10:00:00Z');
    await inscrever(aluna, {
      progresso: { aulasConcluidas: aulas, percentagem: 100, concluidoEm },
    });
    const resposta = await obter('/api/eu/cursos');
    assert.match(resposta.body.dados[0].certificado.codigo, REGEX_CODIGO);
    const certificado = await Certificado.findOne().lean();
    assert.equal(certificado.concluidoEm.toISOString(), concluidoEm.toISOString());
    // Abrir outra vez não cria outro.
    await obter('/api/eu/cursos');
    assert.equal(await Certificado.countDocuments(), 1);
  });
});

describe('Área do aluno', () => {
  test('GET /api/eu/certificados: só os seus', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;
    const minha = await obter('/api/eu/certificados');
    assert.equal(minha.status, 200);
    assert.equal(minha.headers['cache-control'], 'private, no-store');
    assert.deepEqual(Object.keys(minha.body.dados[0]).sort(), [
      'cargaHorariaMin',
      'codigo',
      'concluidoEm',
      'curso',
      'revogado',
      'tituloCurso',
    ]);
    assert.equal(minha.body.dados[0].codigo, codigo);
    assert.deepEqual(minha.body.dados[0].curso, { slug: 'etiqueta-a-mesa' });
    assert.deepEqual((await obter('/api/eu/certificados', outra)).body.dados, []);
  });

  test('PDF: o dono e a administração descarregam; outro aluno → 404; código mau → 400', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;

    const pdf = await binario(obter(`/api/eu/certificados/${codigo.toLowerCase()}/pdf`));
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers['content-type'], 'application/pdf');
    assert.equal(
      pdf.headers['content-disposition'],
      'attachment; filename="certificado-etiqueta-a-mesa.pdf"',
    );
    assert.equal(pdf.headers['cache-control'], 'private, no-store');
    assert.equal(pdf.body.subarray(0, 5).toString(), '%PDF-');
    const texto = pdf.body.toString('latin1');
    assert.match(texto, new RegExp(`\\(Certificado ${codigo}\\)`));
    // A4 horizontal.
    assert.match(texto, /\/MediaBox \[0 0 841\.89 595\.28\]/);

    assert.equal((await obter(`/api/eu/certificados/${codigo}/pdf`, outra)).status, 404);
    assert.equal((await binario(obter(`/api/eu/certificados/${codigo}/pdf`, admin))).status, 200);
    const mau = await obter('/api/eu/certificados/nao-e-um-codigo/pdf');
    assert.equal(mau.status, 400);
    assert.equal(mau.body.erro.codigo, 'VALIDACAO');
    assert.equal((await obter('/api/eu/certificados/VC-0000-0000/pdf')).status, 404);
  });

  test('PDF de um certificado revogado → 409', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;
    await revogar(codigo, { motivo: 'Emitido por engano.' });
    const resposta = await obter(`/api/eu/certificados/${codigo}/pdf`);
    assert.equal(resposta.status, 409);
    assert.equal(resposta.body.erro.codigo, 'ESTADO_INVALIDO');
  });

  test('o PDF gera-se com o texto da configuração e nomes longos', async () => {
    const pdf = await gerarPdfCertificado(
      {
        codigo: 'VC-7K3M-9P2Q',
        nomeAluno: 'Maria da Conceição Fernandes de Almeida e Vasconcelos Ferreira',
        tituloCurso: 'Etiqueta à Mesa',
        cargaHorariaMin: 390,
        concluidoEm: new Date(),
      },
      { nomeFormadora: 'Vanuza', cargo: 'Formadora', texto: 'concluiu o curso' },
      'https://exemplo.ao/certificados/VC-7K3M-9P2Q',
    );
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    assert.match(
      pdf.toString('latin1'),
      /\/URI \(https:\/\/exemplo\.ao\/certificados\/VC-7K3M-9P2Q\)/,
    );
  });
});

describe('Verificação pública', () => {
  test('mostra só os dados públicos; aceita minúsculas; sem cache', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;
    const resposta = await request(app).get(
      `/api/publico/certificados/${codigo.toLowerCase().replace(/-/g, ' ')}`,
    );
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers['cache-control'], 'no-store');
    assert.deepEqual(Object.keys(resposta.body.dados).sort(), [
      'cargaHorariaMin',
      'codigo',
      'concluidoEm',
      'nomeAluno',
      'revogado',
      'tituloCurso',
    ]);
    assert.equal(resposta.body.dados.nomeAluno, 'Aluna Teste');
    assert.doesNotMatch(JSON.stringify(resposta.body), /@exemplo\.ao|\+244/);
  });

  test('inexistente → 404; formato impossível → 400', async () => {
    assert.equal((await request(app).get('/api/publico/certificados/VC-0000-0000')).status, 404);
    const mau = await request(app).get('/api/publico/certificados/abc');
    assert.equal(mau.status, 400);
    assert.equal(mau.body.erro.detalhes[0].campo, 'codigo');
  });

  test('limite de 30 por 15 minutos → 429', async () => {
    for (let i = 0; i < 30; i += 1) {
      assert.equal((await request(app).get('/api/publico/certificados/VC-0000-0000')).status, 404);
    }
    const excesso = await request(app).get('/api/publico/certificados/VC-0000-0000');
    assert.equal(excesso.status, 429);
    assert.equal(excesso.body.erro.codigo, 'LIMITE_EXCEDIDO');
    assert.ok(Number(excesso.headers['retry-after']) > 0);
  });
});

describe('Administração', () => {
  test('pesquisa por código, nome ou curso; aluno → 403', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;

    for (const q of [codigo.toLowerCase(), 'aluna', 'etiqueta a mesa']) {
      const resposta = await obter(`/api/admin/certificados?q=${encodeURIComponent(q)}`, admin);
      assert.equal(resposta.status, 200, q);
      assert.equal(resposta.body.dados.length, 1, q);
      assert.equal(resposta.body.paginacao.total, 1);
    }
    const item = (await obter('/api/admin/certificados', admin)).body.dados[0];
    assert.equal(item.codigo, codigo);
    assert.equal(item.aluno.email, aluna.utilizador.email);
    assert.deepEqual(item.curso, {
      id: String(curso._id),
      slug: 'etiqueta-a-mesa',
      titulo: 'Etiqueta à Mesa',
    });
    assert.equal((await obter('/api/admin/certificados?q=ninguem', admin)).body.dados.length, 0);
    assert.equal((await obter('/api/admin/certificados', aluna)).status, 403);
  });

  test('revogar: guarda quem e porquê; a verificação mostra revogado; segunda vez → 409', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;

    assert.equal((await revogar(codigo, { motivo: 'x' })).status, 400);
    assert.equal((await revogar(codigo, { motivo: 'Emitido por engano.' }, aluna)).status, 403);

    const resposta = await revogar(codigo, { motivo: '  Emitido por engano. ' });
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.dados.revogado, true);
    assert.equal(resposta.body.dados.motivoRevogacao, 'Emitido por engano.');
    const guardado = await Certificado.findOne({ codigo }).lean();
    assert.equal(String(guardado.revogadoPor), String(admin.utilizador._id));

    const publica = await request(app).get(`/api/publico/certificados/${codigo}`);
    assert.equal(publica.body.dados.revogado, true);
    // O cartão do curso deixa de oferecer o certificado, e não se emite outro.
    const cursos = await obter('/api/eu/cursos');
    assert.equal(cursos.body.dados[0].certificado, null);
    assert.equal((await marcar(aulas[1])).body.dados.certificado, null);
    assert.equal(await Certificado.countDocuments(), 1);

    const outraVez = await revogar(codigo, { motivo: 'De novo.' });
    assert.equal(outraVez.status, 409);
    assert.equal(outraVez.body.erro.codigo, 'ESTADO_INVALIDO');
    assert.equal((await revogar('VC-0000-0000', { motivo: 'Teste.' })).status, 404);
  });

  test('a ficha do aluno inclui os certificados', async () => {
    await inscrever(aluna);
    const { codigo } = (await concluir()).body.dados.certificado;
    const ficha = await obter(`/api/admin/alunos/${aluna.utilizador._id}`, admin);
    assert.equal(ficha.status, 200);
    assert.equal(ficha.body.dados.certificados.length, 1);
    assert.equal(ficha.body.dados.certificados[0].codigo, codigo);
  });
});

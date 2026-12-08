// Auditoria de segurança (T13.3): matriz de acesso de todas as rotas e respostas públicas
// sem dados pessoais. Os testes de cada módulo verificam as regras; este verifica que
// nenhuma rota ficou de fora (OWASP A01: controlo de acesso).
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { Certificado } from '../src/modulos/certificados/modelo.js';
import { criarDadosExemplo } from '../src/modulos/manutencao/dadosExemplo.js';
import { configTeste } from './ajuda/config.js';
import { iniciarBdMemoria, pararBdMemoria } from './ajuda/bd.js';
import { criarSessao } from './ajuda/sessoes.js';

const config = configTeste();
const app = criarApp(config, {
  servicoEmail: { enviar: async () => {} },
  servicoYoutube: { validar: async () => ({}) },
});

const ID = new mongoose.Types.ObjectId().toString();
const REF = 'CUR-ABC123';
const CERT = 'VC-ABCD-EFGH';

/** Todas as rotas da administração (src/modulos/[módulo]/rotas.js, montadas em app.js). */
const ROTAS_ADMIN = [
  ['get', '/api/admin/painel'],
  ['get', '/api/admin/configuracoes'],
  ['put', '/api/admin/configuracoes'],
  ['get', '/api/admin/cursos'],
  ['post', '/api/admin/cursos'],
  ['get', `/api/admin/cursos/${ID}`],
  ['put', `/api/admin/cursos/${ID}`],
  ['patch', `/api/admin/cursos/${ID}/estado`],
  ['delete', `/api/admin/cursos/${ID}`],
  ['post', '/api/admin/youtube/validar'],
  ['get', '/api/admin/workshops'],
  ['post', '/api/admin/workshops'],
  ['get', `/api/admin/workshops/${ID}`],
  ['put', `/api/admin/workshops/${ID}`],
  ['patch', `/api/admin/workshops/${ID}/estado`],
  ['post', `/api/admin/workshops/${ID}/cancelar`],
  ['get', `/api/admin/workshops/${ID}/inscritos`],
  ['delete', `/api/admin/workshops/${ID}`],
  ['get', '/api/admin/pedidos'],
  ['get', `/api/admin/pedidos/${REF}`],
  ['post', `/api/admin/pedidos/${REF}/confirmar`],
  ['post', `/api/admin/pedidos/${REF}/rejeitar`],
  ['post', `/api/admin/pedidos/${REF}/cancelar`],
  ['patch', `/api/admin/pedidos/${REF}/nota`],
  ['get', '/api/admin/alunos'],
  ['get', `/api/admin/alunos/${ID}`],
  ['patch', `/api/admin/alunos/${ID}`],
  ['post', `/api/admin/alunos/${ID}/acessos`],
  ['post', `/api/admin/alunos/${ID}/acessos/${ID}/retirar`],
  ['get', '/api/admin/certificados'],
  ['post', `/api/admin/certificados/${CERT}/revogar`],
];

/** Todas as rotas que exigem sessão (aluno ou administradora). */
const ROTAS_SESSAO = [
  ['get', '/api/auth/eu'],
  ['patch', '/api/eu/perfil'],
  ['put', '/api/eu/palavra-passe'],
  ['post', '/api/eu/sair-todas'],
  ['post', '/api/eu/pedidos'],
  ['get', '/api/eu/pedidos'],
  ['get', `/api/eu/pedidos/${REF}`],
  ['post', `/api/eu/pedidos/${REF}/cancelar`],
  ['get', '/api/eu/cursos'],
  ['get', '/api/eu/cursos/etiqueta-a-mesa'],
  ['get', '/api/eu/cursos/etiqueta-a-mesa/estado'],
  ['put', `/api/eu/cursos/etiqueta-a-mesa/aulas/${ID}/concluida`],
  ['delete', `/api/eu/cursos/etiqueta-a-mesa/aulas/${ID}/concluida`],
  ['put', '/api/eu/cursos/etiqueta-a-mesa/ultima-aula'],
  ['get', '/api/eu/certificados'],
  ['get', `/api/eu/certificados/${CERT}/pdf`],
];

/** Campos que nunca podem sair numa resposta pública. */
const PROIBIDOS = [
  'hashPalavraPasse',
  'palavraPasse',
  'versaoToken',
  'papel',
  'alunoId',
  'utilizadorId',
  'email',
  'telefone',
  'participantes',
  'notaInterna',
  'nota',
];

/** Caminhos (a.b.c) de todas as chaves proibidas num objeto, exceto os contactos públicos. */
function chavesProibidas(valor, caminho = '') {
  if (Array.isArray(valor))
    return valor.flatMap((item, i) => chavesProibidas(item, `${caminho}[${i}]`));
  if (!valor || typeof valor !== 'object') return [];
  return Object.entries(valor).flatMap(([chave, filho]) => {
    const aqui = caminho ? `${caminho}.${chave}` : chave;
    if (/(^|\.)contactos$/.test(aqui)) return []; // e-mail e telefones da marca (configurações)
    return [...(PROIBIDOS.includes(chave) ? [aqui] : []), ...chavesProibidas(filho, aqui)];
  });
}

let aluno;

/** Pedido com um corpo vazio e, se houver, o token. */
function pedir(metodo, rota, token) {
  const pedido = request(app)[metodo](rota);
  if (token) pedido.set('Authorization', `Bearer ${token}`);
  return pedido.send({});
}

before(async () => {
  await iniciarBdMemoria();
  await criarDadosExemplo({ ambiente: 'test' });
  aluno = await criarSessao('aluno', config);
});
after(pararBdMemoria);

describe('matriz de acesso', () => {
  test('administração: 401 sem sessão e 403 com sessão de aluno, em todas as rotas', async () => {
    const falhas = [];
    for (const [metodo, rota] of ROTAS_ADMIN) {
      const semSessao = await pedir(metodo, rota);
      const comAluno = await pedir(metodo, rota, aluno.token);
      if (semSessao.status !== 401 || comAluno.status !== 403) {
        falhas.push(`${metodo.toUpperCase()} ${rota}: ${semSessao.status}/${comAluno.status}`);
      }
    }
    assert.deepEqual(falhas, []);
  });

  test('área do aluno: 401 sem sessão e com um token adulterado, em todas as rotas', async () => {
    const adulterado = `${aluno.token.slice(0, -4)}AAAA`;
    const falhas = [];
    for (const [metodo, rota] of ROTAS_SESSAO) {
      const semSessao = await pedir(metodo, rota);
      const comAdulterado = await pedir(metodo, rota, adulterado);
      if (semSessao.status !== 401 || comAdulterado.status !== 401) {
        falhas.push(`${metodo.toUpperCase()} ${rota}: ${semSessao.status}/${comAdulterado.status}`);
      }
    }
    assert.deepEqual(falhas, []);
  });
});

describe('respostas públicas sem dados pessoais nem internos', () => {
  test('catálogo, cursos, workshops, configurações e verificação de certificado', async () => {
    const { codigo } = await Certificado.findOne().lean();
    const rotas = [
      '/api/publico/catalogo',
      '/api/publico/cursos',
      '/api/publico/cursos/etiqueta-a-mesa',
      '/api/publico/workshops',
      '/api/publico/workshops/workshop-etiqueta-social',
      '/api/publico/configuracoes',
      `/api/publico/certificados/${codigo}`,
    ];
    // A verificação apanha mesmo os campos (sem isto, um erro nela passaria em branco).
    assert.deepEqual(chavesProibidas({ a: [{ email: 'x' }], contactos: { email: 'y' } }), [
      'a[0].email',
    ]);
    const encontrados = {};
    for (const rota of rotas) {
      const resposta = await request(app).get(rota);
      assert.equal(resposta.status, 200, rota);
      const chaves = chavesProibidas(resposta.body);
      if (chaves.length) encontrados[rota] = chaves;
    }
    assert.deepEqual(encontrados, {});
  });
});

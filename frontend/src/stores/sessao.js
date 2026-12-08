import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import * as apiAuth from '../api/auth.js';
import { definirFornecedorToken } from '../api/cliente.js';

/** Chave do localStorage (ARCHITECTURE 7.1, decisão A6). */
export const CHAVE_SESSAO = 'vanuza-cursos.sessao';

function lerGuardada() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CHAVE_SESSAO) ?? 'null');
    return guardada && typeof guardada.token === 'string' ? guardada : null;
  } catch {
    return null;
  }
}

/**
 * Sessão do utilizador (ARCHITECTURE 4.4): token, utilizador, iniciar(), entrar(), sair().
 * O utilizador guardado serve só para mostrar o nome sem esperar pela API; as permissões
 * são sempre decididas pela API.
 */
export const useSessao = defineStore('sessao', () => {
  const guardada = lerGuardada();
  const token = ref(guardada?.token ?? null);
  const utilizador = ref(guardada?.utilizador ?? null);
  /** Já se confirmou a sessão com a API (ou não havia sessão)? */
  const iniciada = ref(!token.value);
  /** A sessão guardada já não era válida ao abrir (terminou noutro sítio ou expirou). */
  const expirou = ref(false);
  let inicioEmCurso = null;

  definirFornecedorToken(() => token.value);

  const autenticado = computed(() => Boolean(token.value && utilizador.value));
  const eAdmin = computed(() => utilizador.value?.papel === 'admin');
  const primeiroNome = computed(() => utilizador.value?.nome?.split(' ')[0] ?? '');

  function guardar() {
    if (token.value && utilizador.value) {
      localStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({ token: token.value, utilizador: utilizador.value }),
      );
    } else {
      localStorage.removeItem(CHAVE_SESSAO);
    }
  }

  function definirSessao(novoToken, novoUtilizador) {
    expirou.value = false;
    token.value = novoToken;
    utilizador.value = novoUtilizador;
    iniciada.value = true;
    guardar();
  }

  /** Esquece a sessão neste dispositivo (o JWT não tem estado no servidor). */
  function limpar() {
    token.value = null;
    utilizador.value = null;
    iniciada.value = true;
    guardar();
  }

  /**
   * Confirma a sessão guardada com GET /api/auth/eu (uma vez por arranque).
   * Sem ligação, mantém a sessão guardada (a PWA continua a funcionar offline);
   * um 401 limpa-a.
   */
  function iniciar() {
    if (iniciada.value) return Promise.resolve();
    inicioEmCurso ??= apiAuth
      .obterEu()
      .then((dados) => definirSessao(token.value, dados))
      .catch((erro) => {
        if (erro?.estado === 401) {
          limpar();
          expirou.value = true;
        } else {
          iniciada.value = true;
        }
      })
      .finally(() => {
        inicioEmCurso = null;
      });
    return inicioEmCurso;
  }

  async function entrar(credenciais) {
    const dados = await apiAuth.entrar(credenciais);
    definirSessao(dados.token, dados.utilizador);
    return dados.utilizador;
  }

  async function registar(dadosConta) {
    const dados = await apiAuth.registar(dadosConta);
    definirSessao(dados.token, dados.utilizador);
    return dados.utilizador;
  }

  function sair() {
    limpar();
  }

  /** Depois de mudar a palavra-passe, a API devolve um token novo para esta sessão. */
  function substituirToken(novoToken) {
    token.value = novoToken;
    guardar();
  }

  function atualizarUtilizador(dados) {
    utilizador.value = dados;
    guardar();
  }

  return {
    token,
    utilizador,
    iniciada,
    expirou,
    autenticado,
    eAdmin,
    primeiroNome,
    iniciar,
    entrar,
    registar,
    sair,
    limpar,
    substituirToken,
    atualizarUtilizador,
  };
});

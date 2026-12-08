import { regressoSeguro } from '../utilitarios/regresso.js';

/** Destino inicial de cada perfil depois de entrar. */
export function areaInicial(sessao) {
  return sessao.eAdmin ? { name: 'admin' } : { name: 'conta-cursos' };
}

/**
 * Decide se a navegação pode seguir (ARCHITECTURE 4.1: meta requerSessao, requerAdmin,
 * apenasVisitantes). É só conforto de navegação: quem decide as permissões é sempre a API.
 * @param {import('vue-router').RouteLocationNormalized} para
 * @param {{ autenticado: boolean, eAdmin: boolean, expirou?: boolean }} sessao
 * @returns {true | import('vue-router').RouteLocationRaw}
 */
export function decidirAcesso(para, sessao) {
  const { requerSessao, requerAdmin, apenasVisitantes } = para.meta;

  if ((requerSessao || requerAdmin) && !sessao.autenticado) {
    // Uma sessão guardada que a API recusou ao abrir: explica porque tem de entrar de novo.
    const motivo = sessao.expirou ? { motivo: 'sessao-expirada' } : {};
    return { name: 'entrar', query: { regresso: para.fullPath, ...motivo } };
  }
  if (requerAdmin && !sessao.eAdmin) {
    return { name: 'conta-cursos' };
  }
  if (apenasVisitantes && sessao.autenticado) {
    return regressoSeguro(para.query.regresso) ?? areaInicial(sessao);
  }
  return true;
}

/**
 * Sessão expirada a meio da utilização (401 NAO_AUTENTICADO): limpa a sessão e, se a página
 * exigir sessão, leva para /entrar com a mensagem e o regresso à página atual.
 */
export function tratarSessaoExpirada(router, sessao) {
  sessao.limpar();
  const atual = router.currentRoute.value;
  if (atual.meta.requerSessao || atual.meta.requerAdmin) {
    router.push({ name: 'entrar', query: { regresso: atual.fullPath, motivo: 'sessao-expirada' } });
  }
}

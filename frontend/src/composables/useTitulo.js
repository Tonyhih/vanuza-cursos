import { onBeforeUnmount, toValue, watchEffect } from 'vue';

export const NOME_SITE = 'Vanuza Cursos';
export const DESCRICAO_PADRAO =
  'Cursos online e workshops presenciais de etiqueta, protocolo e imagem. Assista quando quiser e combine o pagamento no WhatsApp.';

function metaDescricao() {
  let meta = document.head.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'description';
    document.head.append(meta);
  }
  return meta;
}

/** Aplica o título do separador e a meta descrição. */
export function aplicarTitulo(titulo, descricao) {
  document.title = titulo ? `${titulo} | ${NOME_SITE}` : NOME_SITE;
  metaDescricao().content = descricao || DESCRICAO_PADRAO;
}

/**
 * Título e meta descrição de páginas com dados (ex.: o nome do curso). As restantes usam
 * `meta.titulo` / `meta.descricao` da rota (router/index.js).
 * @param {import('vue').MaybeRefOrGetter<string | null | undefined>} titulo
 * @param {import('vue').MaybeRefOrGetter<string | null | undefined>} [descricao]
 */
export function useTitulo(titulo, descricao) {
  const parar = watchEffect(() => {
    const valor = toValue(titulo);
    if (valor) aplicarTitulo(valor, toValue(descricao));
  });
  onBeforeUnmount(parar);
}

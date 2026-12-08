/** Dados de exemplo partilhados pelos testes. */

export const CURSO_API = {
  id: 'c1',
  slug: 'etiqueta-a-mesa',
  titulo: 'Etiqueta à Mesa',
  resumo: 'Tudo para estar à vontade num jantar formal.',
  descricao: 'Um curso prático sobre comportamento à mesa.',
  aprendizagens: ['Usar os talheres'],
  publicoAlvo: null,
  imagemCapaUrl: null,
  idVideoApresentacao: null,
  precoKz: 25000,
  estado: 'rascunho',
  destaque: false,
  ordem: 0,
  publicadoEm: null,
  modulos: [
    {
      id: 'm1',
      titulo: 'Começar',
      aulas: [
        {
          id: 'a1',
          titulo: 'Os talheres',
          descricao: null,
          idVideo: 'dQw4w9WgXcQ',
          duracaoMin: 12,
          gratuita: true,
        },
      ],
    },
  ],
  totalAulas: 1,
  duracaoTotalMin: 12,
  versao: 3,
};

/** CursoCartao (API.md 5). */
export const CARTAO_PUBLICO = {
  id: 'c1',
  slug: 'etiqueta-a-mesa',
  titulo: 'Etiqueta à Mesa',
  resumo: 'Regras práticas para refeições formais.',
  publicoAlvo: null,
  imagemCapaUrl: null,
  idVideoApresentacao: 'dQw4w9WgXcQ',
  precoKz: 25000,
  destaque: true,
  totalAulas: 3,
  duracaoTotalMin: 25,
};

/** CursoDetalhe: só a aula gratuita traz idVideo. */
export const DETALHE_PUBLICO = {
  ...CARTAO_PUBLICO,
  publicoAlvo: 'Quem recebe convidados.',
  descricao: 'Primeiro parágrafo.\n\nSegundo parágrafo.',
  aprendizagens: ['Usar os talheres', 'Brindar'],
  modulos: [
    {
      id: 'm1',
      titulo: 'Começar',
      aulas: [
        { id: 'a1', titulo: 'Boas-vindas', duracaoMin: 5, gratuita: true, idVideo: 'aB3_-9xYz01' },
        { id: 'a2', titulo: 'Os talheres', duracaoMin: 12, gratuita: false },
        { id: 'a3', titulo: 'Os copos', duracaoMin: 8, gratuita: false },
      ],
    },
  ],
};

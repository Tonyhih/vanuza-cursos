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

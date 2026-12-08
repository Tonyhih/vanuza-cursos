/**
 * Documento único de configurações (DATABASE.md 4.7), com valores por omissão.
 * Sem número de WhatsApp: a administradora preenche-o no painel.
 * $setOnInsert: correr de novo não altera o que já foi editado.
 * @param {import('mongodb').Db} bd
 */
export async function aplicar(bd) {
  const agora = new Date();
  await bd.collection('configuracoes').updateOne(
    { _id: 'geral' },
    {
      $setOnInsert: {
        mensagemWhatsapp:
          'Olá! Fiz o pedido {referencia} ({item}, {valor}) na Vanuza Cursos. O meu nome é {nome}.',
        contactos: { telefones: [] },
        redes: {},
        sobre: { titulo: 'Sobre a formadora', texto: '' },
        certificado: {
          nomeFormadora: '',
          cargo: 'Formadora',
          texto: 'concluiu com aproveitamento o curso',
        },
        criadoEm: agora,
        atualizadoEm: agora,
        __v: 0,
      },
    },
    { upsert: true },
  );
}

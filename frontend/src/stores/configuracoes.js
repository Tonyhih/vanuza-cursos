import { defineStore } from 'pinia';
import { ref } from 'vue';

/**
 * Configurações públicas do site (DATABASE.md 4.7).
 * PROVISÓRIO (F3): valores de exemplo, claramente falsos. Em F5 (T5.2) passam a vir de
 * GET /api/publico/configuracoes e do catalogo.json.
 */
const EXEMPLO = {
  whatsapp: '+244900000000',
  mensagemWhatsapp:
    'Olá! Fiz o pedido {referencia} ({item}, {valor}) na Vanuza Cursos. O meu nome é {nome}.',
  contactos: { telefones: ['+244900000000'], email: 'contacto@exemplo.ao' },
  redes: {
    facebook: 'https://www.facebook.com/',
    instagram: 'https://www.instagram.com/',
    tiktok: 'https://www.tiktok.com/',
    youtube: 'https://www.youtube.com/',
  },
  sobre: {
    titulo: 'Sobre a formadora',
    texto:
      'Texto de exemplo. Aqui vai a apresentação da formadora: o seu percurso, a experiência em etiqueta e protocolo e a forma como ensina, com proximidade e elegância.',
    fotoUrl: '',
  },
};

export const useConfiguracoes = defineStore('configuracoes', () => {
  const whatsapp = ref(EXEMPLO.whatsapp);
  const mensagemWhatsapp = ref(EXEMPLO.mensagemWhatsapp);
  const contactos = ref(EXEMPLO.contactos);
  const redes = ref(EXEMPLO.redes);
  const sobre = ref(EXEMPLO.sobre);

  return { whatsapp, mensagemWhatsapp, contactos, redes, sobre };
});

import { createApp } from 'vue';
import { createPinia } from 'pinia';

// Fontes servidas pelo próprio site: só o subconjunto latino e os pesos do DESIGN.md 3.1.
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './estilos/principal.css';

import App from './App.vue';
import { criarRouter } from './router/index.js';
import { tratarSessaoExpirada } from './router/guardas.js';
import { definirTratadorSessaoExpirada } from './api/cliente.js';
import { useSessao } from './stores/sessao.js';
import { useConfiguracoes } from './stores/configuracoes.js';

const app = createApp(App);
app.use(createPinia());
const router = criarRouter();
app.use(router);

const sessao = useSessao();
definirTratadorSessaoExpirada(() => tratarSessaoExpirada(router, sessao));

// Sem esperar: a página mostra logo a última versão conhecida.
useConfiguracoes().carregar();

app.mount('#app');

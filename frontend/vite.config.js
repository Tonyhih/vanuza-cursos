import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }) => {
  const ambiente = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: ambiente.VITE_BASE || '/',
    plugins: [vue()],
    test: {
      environment: 'jsdom',
      include: ['testes/**/*.test.js'],
      setupFiles: ['testes/preparar.js'],
    },
  };
});

import { useRouter } from 'vue-router';
import { useSessao } from '../stores/sessao.js';
import { useNotificacoes } from '../stores/notificacoes.js';

/** Sair desta sessão: limpa o token, volta ao início e confirma com um toast. */
export function useSair() {
  const sessao = useSessao();
  const router = useRouter();
  const notificacoes = useNotificacoes();

  return async function sair() {
    sessao.sair();
    await router.push({ name: 'inicio' });
    notificacoes.mostrar('Saiu da sua conta.');
  };
}

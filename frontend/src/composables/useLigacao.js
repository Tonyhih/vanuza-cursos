import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Indica se o dispositivo tem ligação à internet (eventos "online"/"offline" do browser).
 */
export function useLigacao() {
  const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine);

  const atualizar = () => {
    online.value = navigator.onLine;
  };

  onMounted(() => {
    window.addEventListener('online', atualizar);
    window.addEventListener('offline', atualizar);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('online', atualizar);
    window.removeEventListener('offline', atualizar);
  });

  return { online };
}

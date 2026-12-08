// Preparação comum dos testes: o jsdom não implementa algumas APIs do browser.
// Os testes com `@vitest-environment node` (scripts da build) não têm window.

if (typeof window !== 'undefined') {
  // <dialog>: showModal() e close() (usados pelo Dialogo.vue).
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close() {
      if (!this.open) return;
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  }

  // scrollTo: chamado pelo scrollBehavior do router.
  window.scrollTo = () => {};
}

// Sem rede nos testes: um pedido que o teste não simulou falha como "sem ligação".
globalThis.fetch = () => Promise.reject(new TypeError('Sem rede nos testes.'));

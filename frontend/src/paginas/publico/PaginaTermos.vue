<script setup>
// Termos de utilização (RF-58). Texto provisório: revisto antes do lançamento (F14).
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
</script>

<template>
  <article class="contentor secao largura-leitura legal">
    <h1>Termos de utilização</h1>
    <hr class="filete-titulo" />
    <AvisoEmLinha tipo="aviso">
      Texto provisório. Vai ser revisto antes do lançamento da plataforma.
    </AvisoEmLinha>

    <h2>Conta</h2>
    <p>
      Para pedir um curso ou inscrever-se num workshop precisa de uma conta, com dados verdadeiros.
      A conta é pessoal: não partilhe a sua palavra-passe.
    </p>

    <h2>Pedidos e pagamento</h2>
    <p>
      Cada pedido tem uma referência. A forma de pagamento combina-se por WhatsApp, com a referência
      do pedido. O acesso a um curso, ou o lugar num workshop, fica garantido quando o pagamento é
      confirmado. Um pedido sem pagamento pode ser cancelado.
    </p>

    <h2>Acesso aos cursos</h2>
    <p>
      Um curso pago fica disponível na sua conta sem prazo, enquanto a plataforma existir. Os vídeos
      e materiais são para uso pessoal: não é permitido gravá-los, copiá-los, partilhar as ligações
      ou dar acesso à sua conta a outras pessoas. Contas que o façam podem ser suspensas.
    </p>

    <h2>Workshops presenciais</h2>
    <p>
      As vagas são limitadas e atribuídas pela ordem de confirmação do pagamento. Nas sessões para
      crianças, a inscrição é feita por um adulto responsável. Se um workshop for adiado ou
      cancelado, avisamos por e-mail ou WhatsApp. Trocas de data, cancelamentos e reembolsos
      combinam-se directamente connosco.
    </p>

    <h2>Certificados</h2>
    <p>
      O certificado de um curso online é emitido quando conclui todas as aulas e tem um código de
      verificação público. Um certificado pode ser revogado se for obtido de forma indevida.
    </p>

    <h2>Alterações</h2>
    <p>
      Podemos actualizar estes termos. A versão em vigor é sempre a que está publicada nesta página.
    </p>
  </article>
</template>

<style scoped>
.legal {
  display: grid;
  gap: var(--esp-4);
}

.legal h2 {
  margin-top: var(--esp-6);
}
</style>

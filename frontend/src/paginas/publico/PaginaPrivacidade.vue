<script setup>
// Política de privacidade (RF-58). Texto provisório: a dona do projeto revê-o com um jurista
// antes do lançamento (IMPLEMENTATION_PLAN.md, F14).
import AvisoEmLinha from '../../componentes/base/AvisoEmLinha.vue';
import { useConfiguracoes } from '../../stores/configuracoes.js';

const configuracoes = useConfiguracoes();
</script>

<template>
  <article class="contentor secao largura-leitura legal">
    <h1>Política de privacidade</h1>
    <hr class="filete-titulo" />
    <AvisoEmLinha tipo="aviso">
      Texto provisório. Vai ser revisto antes do lançamento da plataforma.
    </AvisoEmLinha>

    <h2>Quem trata os seus dados</h2>
    <p>
      A Vanuza Cursos trata os dados pessoais recolhidos nesta plataforma, nos termos da Lei n.º
      22/11, de 17 de Junho (Lei da Protecção de Dados Pessoais de Angola).
    </p>

    <h2>Que dados recolhemos</h2>
    <ul>
      <li>Conta: nome, e-mail, número de telefone e palavra-passe (guardada cifrada).</li>
      <li>Pedidos: os cursos e workshops que pediu, valores e estado do pagamento.</li>
      <li>
        Workshops para crianças: nome e idade de cada participante, indicados pelo adulto
        responsável.
      </li>
      <li>Progresso: as aulas concluídas e os certificados emitidos.</li>
    </ul>
    <p>
      Não guardamos dados de cartões nem de contas bancárias: o pagamento combina-se fora da
      plataforma, por WhatsApp.
    </p>

    <h2>Para que os usamos</h2>
    <ul>
      <li>Dar acesso aos cursos e confirmar inscrições em workshops.</li>
      <li>Enviar e-mails da conta, como a recuperação da palavra-passe.</li>
      <li>Emitir e verificar certificados.</li>
    </ul>
    <p>Não vendemos nem cedemos os seus dados para fins publicitários.</p>

    <h2>Serviços que usamos</h2>
    <p>
      Os dados ficam guardados em serviços de alojamento de terceiros (base de dados, servidor e
      envio de e-mails), que os tratam apenas por nossa conta. Os vídeos das aulas estão alojados no
      YouTube, que aplica a sua própria política de privacidade quando os vê.
    </p>

    <h2>Os seus direitos</h2>
    <p>
      Pode pedir acesso, correcção ou eliminação dos seus dados, e opor-se ao seu tratamento. Na sua
      conta pode corrigir o nome e o telefone e eliminar a conta. Para outros pedidos, contacte-nos.
    </p>

    <h2>Contacto</h2>
    <p v-if="configuracoes.contactos.email">
      E-mail:
      <a :href="`mailto:${configuracoes.contactos.email}`">{{ configuracoes.contactos.email }}</a>
    </p>
    <p v-else>Use os contactos indicados no fundo da página.</p>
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

.legal ul {
  display: grid;
  gap: var(--esp-2);
  padding-left: var(--esp-6);
}
</style>

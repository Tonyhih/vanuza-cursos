<script setup>
// Ícones da navegação da conta e da administração (Lucide, traço 1.5).
import { computed } from 'vue';
import {
  Award,
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  Receipt,
  Settings,
  UserRound,
  UsersRound,
} from 'lucide-vue-next';

const ICONES = {
  cursos: BookOpen,
  workshops: CalendarDays,
  pedidos: Receipt,
  perfil: UserRound,
  painel: LayoutDashboard,
  configuracoes: Settings,
  alunos: UsersRound,
  certificados: Award,
};

const props = defineProps({
  nome: { type: String, required: true },
  tamanho: { type: Number, default: 22 },
});

const componente = computed(() => ICONES[props.nome]);
</script>

<template>
  <component :is="componente" :size="tamanho" :stroke-width="1.5" aria-hidden="true" />
</template>

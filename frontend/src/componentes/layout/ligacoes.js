/** Ligações da navegação pública (DESIGN.md 7.1). Sobre e Contactos são secções da landing page. */
export const LIGACOES_PUBLICAS = [
  { texto: 'Cursos', para: { name: 'cursos' } },
  { texto: 'Workshops', para: { name: 'workshops' } },
  { texto: 'Sobre', para: { name: 'inicio', hash: '#sobre' } },
  { texto: 'Contactos', para: { name: 'inicio', hash: '#contactos' } },
];

/** Ordem das redes sociais no site. */
export const ORDEM_REDES = ['facebook', 'instagram', 'tiktok', 'youtube'];

/** Navegação do aluno (DESIGN.md 7.2): 4 destinos, ícone + texto. */
export const LIGACOES_CONTA = [
  {
    texto: 'Os meus cursos',
    textoCurto: 'Cursos',
    para: { name: 'conta-cursos' },
    icone: 'cursos',
  },
  {
    texto: 'Workshops',
    textoCurto: 'Workshops',
    para: { name: 'conta-workshops' },
    icone: 'workshops',
  },
  { texto: 'Pedidos', textoCurto: 'Pedidos', para: { name: 'conta-pedidos' }, icone: 'pedidos' },
  { texto: 'Perfil', textoCurto: 'Perfil', para: { name: 'conta-perfil' }, icone: 'perfil' },
];

/** Navegação da administração (DESIGN.md 7.3). Cada fase acrescenta a sua secção. */
export const LIGACOES_ADMIN = [
  { texto: 'Painel', para: { name: 'admin' }, icone: 'painel', exato: true },
  { texto: 'Pedidos', para: { name: 'admin-pedidos' }, icone: 'pedidos' },
  { texto: 'Alunos', para: { name: 'admin-alunos' }, icone: 'alunos' },
  { texto: 'Cursos', para: { name: 'admin-cursos' }, icone: 'cursos' },
  { texto: 'Workshops', para: { name: 'admin-workshops' }, icone: 'workshops' },
  { texto: 'Certificados', para: { name: 'admin-certificados' }, icone: 'certificados' },
  { texto: 'Configurações', para: { name: 'admin-configuracoes' }, icone: 'configuracoes' },
];

// T13.2: acessibilidade. axe-core (WCAG 2.2 A e AA) em todas as páginas principais,
// navegação só por teclado e conteúdo sem deslocamento horizontal a 320 px (zoom a 400 %).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ADMIN, MARIA } from '../ambiente/contas.js';
import { entrar } from './ajudas.js';

const REGRAS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

const PUBLICAS = [
  '/',
  '/cursos',
  '/cursos/etiqueta-a-mesa',
  '/workshops',
  '/workshops/workshop-etiqueta-social',
  '/certificados',
  '/privacidade',
  '/termos',
  '/entrar',
  '/registar',
  '/recuperar',
  '/redefinir?token=exemplo',
  '/pagina-que-nao-existe',
];
const ALUNO = [
  '/conta/cursos',
  '/conta/workshops',
  '/conta/pedidos',
  '/conta/perfil',
  '/aprender/etiqueta-a-mesa',
  '/workshops/workshop-etiqueta-social/inscrever',
];
const ADMINISTRACAO = [
  '/admin',
  '/admin/cursos',
  '/admin/cursos/novo',
  '/admin/workshops',
  '/admin/workshops/novo',
  '/admin/pedidos',
  '/admin/alunos',
  '/admin/certificados',
  '/admin/configuracoes',
];

/** Abre a página e espera que os dados cheguem (título visível e rede parada). */
async function abrir(page, caminho) {
  await page.goto(caminho);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/** Corre o axe e devolve as violações num formato curto. */
async function violacoes(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(REGRAS_WCAG).analyze();
  return violations.map((v) => ({
    regra: v.id,
    impacto: v.impact,
    descricao: v.help,
    alvos: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
  }));
}

/** Analisa cada página e falha com a lista completa, para corrigir tudo de uma vez. */
async function analisarPaginas(page, testInfo, caminhos) {
  const encontradas = {};
  for (const caminho of caminhos) {
    await abrir(page, caminho);
    const lista = await violacoes(page);
    if (lista.length) encontradas[caminho] = lista;
  }
  await testInfo.attach('violacoes-axe.json', {
    body: JSON.stringify(encontradas, null, 2),
    contentType: 'application/json',
  });
  expect(encontradas, JSON.stringify(encontradas, null, 2)).toEqual({});
}

/** Links da primeira linha de uma tabela ou lista (páginas de detalhe da administração). */
async function primeiroDetalhe(page, lista, padrao) {
  await abrir(page, lista);
  const href = await page
    .locator(`main a[href*="${padrao}"]`)
    .evaluateAll(
      (links, p) => links.map((a) => a.getAttribute('href')).find((h) => !h.endsWith(p)),
      '/novo',
    );
  expect(href, `sem detalhe em ${lista}`).toBeTruthy();
  return new URL(href, page.url()).pathname;
}

test.describe('axe (WCAG 2.2 AA)', () => {
  test('páginas públicas', async ({ page }, testInfo) => {
    await analisarPaginas(page, testInfo, PUBLICAS);
  });

  test('páginas do aluno', async ({ page }, testInfo) => {
    await entrar(page, MARIA);
    await abrir(page, '/conta/cursos');
    const codigo = (
      await page
        .getByText(/VC-[0-9A-Z]{4}-[0-9A-Z]{4}/)
        .first()
        .textContent()
    ).match(/VC-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0];
    await analisarPaginas(page, testInfo, [...ALUNO, `/certificados/${codigo}`]);
  });

  test('páginas da administração', async ({ page }, testInfo) => {
    await entrar(page, ADMIN);
    const detalhes = [
      await primeiroDetalhe(page, '/admin/cursos', '/admin/cursos/'),
      await primeiroDetalhe(page, '/admin/workshops', '/admin/workshops/'),
      await primeiroDetalhe(page, '/admin/alunos', '/admin/alunos/'),
    ];
    await analisarPaginas(page, testInfo, [...ADMINISTRACAO, ...detalhes]);
  });
});

test.describe('teclado e zoom', () => {
  test('só com o teclado: saltar para o conteúdo e entrar', async ({ page }) => {
    await page.goto('/entrar');
    await page.keyboard.press('Tab');
    const saltar = page.getByRole('link', { name: 'Saltar para o conteúdo' });
    await expect(saltar).toBeFocused();
    await expect(saltar).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#conteudo$/);

    // Do conteúdo, Tab até ao campo do e-mail; o foco tem de se ver.
    const email = page.getByLabel('E-mail');
    for (let i = 0; i < 15 && !(await email.evaluate((e) => e === document.activeElement)); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(email).toBeFocused();
    // O contorno pode estar no campo ou na caixa que o envolve (.campo__caixa:focus-within).
    const contorno = await email.evaluate((e) => {
      for (let el = e; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).outlineStyle !== 'none') return true;
      }
      return false;
    });
    expect(contorno).toBe(true);

    await page.keyboard.type(MARIA);
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Palavra-passe')).toBeFocused();
    await page.keyboard.type('exemplo-vanuza-2026');
    await page.keyboard.press('Enter');
    await expect(page).not.toHaveURL(/\/entrar/);
  });

  test('a 320 px de largura (zoom a 400 %) nada obriga a deslocar na horizontal', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const largas = [];
    for (const caminho of PUBLICAS) {
      await abrir(page, caminho);
      const excesso = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (excesso > 0) largas.push(`${caminho}: +${excesso}px`);
    }
    expect(largas).toEqual([]);
  });
});

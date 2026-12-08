// Landing com a API em baixo (catalogo.json da build) e sessão expirada.
import { expect, test } from '@playwright/test';
import { URL_API } from '../ambiente/portas.js';
import { emailAluno } from '../ambiente/contas.js';
import { entrar } from './ajudas.js';

test('com a API em baixo, a landing mostra os cursos do catálogo estático', async ({ page }) => {
  await page.route(`${URL_API}/**`, (rota) => rota.abort('connectionrefused'));
  await page.goto('/');
  const cursos = page.locator('#cursos');
  await expect(cursos.getByRole('link', { name: 'Etiqueta à Mesa' })).toBeVisible();
  await expect(cursos.getByRole('link', { name: 'Imagem Pessoal e Postura' })).toBeVisible();
  await expect(page.getByText('Não foi possível carregar')).toHaveCount(0);
});

test('sessão terminada noutro dispositivo: volta a entrar e regressa à página', async ({
  page,
}, testInfo) => {
  await entrar(page, emailAluno('sessao', testInfo.project.name));
  await page.goto('/conta/cursos');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // "Terminar todas as sessões" a partir de outro sítio: o token desta deixa de valer.
  const token = await page.evaluate(
    () => JSON.parse(localStorage.getItem('vanuza-cursos.sessao')).token,
  );
  const resposta = await page.request.post(`${URL_API}/api/eu/sair-todas`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(resposta.status()).toBe(204);

  await page.goto('/conta/pedidos');
  await expect(page).toHaveURL(/\/entrar/);
  await expect(
    page.getByText('A sua sessão terminou. Entre de novo para continuar.'),
  ).toBeVisible();

  await page.getByLabel('E-mail').fill(emailAluno('sessao', testInfo.project.name));
  await page.getByLabel('Palavra-passe').fill('exemplo-vanuza-2026');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/conta\/pedidos/);
});

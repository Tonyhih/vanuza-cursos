// J1 + J2: descobrir um curso, criar conta e fazer o pedido com a mensagem do WhatsApp.
import { expect, test } from '@playwright/test';
import { mensagemWhatsapp, visivel } from './ajudas.js';

test('visitante descobre um curso, cria conta e combina o pagamento no WhatsApp', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/A arte de se apresentar/i);

  const cursos = page.locator('#cursos');
  await cursos.getByRole('link', { name: 'Imagem Pessoal e Postura' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Imagem Pessoal e Postura' }),
  ).toBeVisible();
  await expect(visivel(page.getByText('30.000 Kz'))).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Programa' })).toBeVisible();

  // Sem sessão, "Inscrever-me" leva a entrar e depois volta ao curso.
  await visivel(page.getByRole('link', { name: 'Inscrever-me' })).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByRole('link', { name: 'Criar conta' }).click();

  const email = `j2-${testInfo.project.name}-${Date.now()}@exemplo.ao`;
  await page.getByLabel('Nome').fill('Teresa Mendes');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Telefone (WhatsApp)').fill('923 111 222');
  await page.getByLabel('Palavra-passe').fill('uma-palavra-passe-longa');
  await page.getByLabel(/Li e aceito a/).check();
  await page.getByRole('button', { name: 'Criar conta' }).click();

  // Volta ao curso, já com sessão.
  await expect(page).toHaveURL(/\/cursos\/imagem-pessoal-e-postura/);
  await visivel(page.getByRole('button', { name: 'Inscrever-me' })).click();

  await expect(page).toHaveURL(/\/checkout\/imagem-pessoal-e-postura\?referencia=CUR-/);
  const referencia = new URL(page.url()).searchParams.get('referencia');
  const mensagem = await mensagemWhatsapp(
    page.getByRole('link', { name: /Combinar pagamento no WhatsApp/ }),
  );
  expect(mensagem).toContain(referencia);
  expect(mensagem).toContain('Imagem Pessoal e Postura');
  expect(mensagem).toContain('Teresa');

  // O pedido fica em "Pedidos" como pendente (só um pendente pode ser cancelado).
  await page.goto('/conta/pedidos');
  await expect(page.getByRole('button', { name: `Cancelar pedido ${referencia}` })).toBeVisible();
});

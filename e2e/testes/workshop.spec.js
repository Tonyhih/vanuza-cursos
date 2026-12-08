// J6: inscrição num workshop presencial, com participante criança e idade.
import { expect, test } from '@playwright/test';
import { emailAluno } from '../ambiente/contas.js';
import { mensagemWhatsapp } from './ajudas.js';

test('visitante escolhe uma sessão, entra e inscreve um participante', async ({
  page,
}, testInfo) => {
  await page.goto('/workshops');
  await page.getByRole('link', { name: 'Workshop Etiqueta Social e à Mesa' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Workshop Etiqueta Social e à Mesa',
  );
  await expect(page.getByRole('heading', { name: 'Sessões' })).toBeVisible();

  await page.getByRole('link', { name: 'Inscrever-me' }).first().click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByLabel('E-mail').fill(emailAluno('workshop', testInfo.project.name));
  await page.getByLabel('Palavra-passe').fill('exemplo-vanuza-2026');
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page).toHaveURL(/\/workshops\/workshop-etiqueta-social\/inscrever/);
  await page.getByText('Crianças').first().click();
  await page.getByLabel('Nome do participante').fill('Rui Mendes');
  await page.getByLabel('Idade do participante').fill('8');
  await page.getByRole('button', { name: 'Confirmar inscrição' }).click();

  await expect(page.getByText(/WSH-[0-9A-Z]{6}/).first()).toBeVisible();
  const referencia = (
    await page
      .getByText(/WSH-[0-9A-Z]{6}/)
      .first()
      .textContent()
  ).trim();
  const mensagem = await mensagemWhatsapp(
    page.getByRole('link', { name: /Combinar pagamento no WhatsApp/ }),
  );
  expect(mensagem).toContain(referencia);
  expect(mensagem).toContain('15.000 Kz');

  await page.goto('/conta/workshops');
  await expect(page.getByText('Rui Mendes')).toBeVisible();
});

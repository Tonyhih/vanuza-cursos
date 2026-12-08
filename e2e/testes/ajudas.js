import { expect } from '@playwright/test';
import { PALAVRA_PASSE } from '../ambiente/contas.js';

/** O primeiro elemento visível (ex.: a barra de compra no telemóvel ou o cartão no desktop). */
export const visivel = (localizador) => localizador.filter({ visible: true }).first();

/** Entra pela página "Entrar" e espera sair dela. */
export async function entrar(page, email, palavraPasse = PALAVRA_PASSE) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Palavra-passe').fill(palavraPasse);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

/** Lê o link do WhatsApp e devolve a mensagem já escrita. */
export async function mensagemWhatsapp(ligacao) {
  const href = await ligacao.getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/244900000000\?text=/);
  return new URL(href).searchParams.get('text');
}

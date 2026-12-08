// J7: o certificado de quem concluiu o curso e a verificação pública.
import { expect, test } from '@playwright/test';
import { MARIA } from '../ambiente/contas.js';
import { entrar, visivel } from './ajudas.js';

test('aluna descarrega o certificado e qualquer pessoa o verifica', async ({ page }) => {
  await entrar(page, MARIA);
  await page.goto('/conta/cursos');
  const transferencia = page.waitForEvent('download');
  await visivel(page.getByRole('button', { name: /Descarregar certificado/ })).click();
  const ficheiro = await transferencia;
  expect(ficheiro.suggestedFilename()).toMatch(/\.pdf$/);
  const caminho = await ficheiro.path();
  const { readFile } = await import('node:fs/promises');
  expect((await readFile(caminho)).subarray(0, 5).toString()).toBe('%PDF-');

  const codigo = (
    await page
      .getByText(/VC-[0-9A-Z]{4}-[0-9A-Z]{4}/)
      .first()
      .textContent()
  ).match(/VC-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0];

  // Verificação pública, sem sessão e com o código escrito de outra forma.
  await page.evaluate(() => localStorage.clear());
  await page.goto(`/certificados/${codigo.toLowerCase().replaceAll('-', ' ')}`);
  await expect(page).toHaveURL(new RegExp(`/certificados/${codigo}$`));
  await expect(page.getByText('Maria Silva')).toBeVisible();
  await expect(page.getByText('Etiqueta à Mesa')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Certificado válido' })).toBeVisible();
});

// J5 → J3: a administradora confirma o pagamento e o aluno estuda (progresso).
import { expect, test } from '@playwright/test';
import { ADMIN, emailAluno, referenciaEstudar } from '../ambiente/contas.js';
import { entrar, visivel } from './ajudas.js';

test('a administradora confirma o pedido e o aluno começa o curso', async ({ page }, testInfo) => {
  const referencia = referenciaEstudar(testInfo.project.name);

  // J5: procurar o pedido pela referência (vem do WhatsApp) e confirmar o pagamento.
  await entrar(page, ADMIN);
  await page.goto('/admin/pedidos');
  await page.getByLabel('Procurar pedido').fill(referencia.toLowerCase().replace('-', ''));
  await page.getByRole('button', { name: 'Procurar' }).click();
  await visivel(page.getByRole('button', { name: `Confirmar ${referencia}` })).click();

  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toContainText(referencia);
  await dialogo.getByLabel('Multicaixa Express').check();
  await dialogo.getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByText(`Pedido ${referencia} confirmado`)).toBeVisible();

  // J3: o aluno vê o curso em "Os meus cursos", abre-o e marca a 1.ª aula como concluída.
  await page.evaluate(() => localStorage.clear());
  await entrar(page, emailAluno('estudar', testInfo.project.name));
  await page.goto('/conta/cursos');
  await visivel(page.getByRole('link', { name: /Começar/ })).click();

  await expect(page).toHaveURL(/\/aprender\/imagem-pessoal-e-postura/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A primeira impressão');
  await expect(page.getByRole('button', { name: /^Reproduzir: Vídeo da aula/ })).toBeVisible();
  await page.getByRole('button', { name: 'Marcar como concluída' }).click();
  await expect(page.getByRole('button', { name: 'Concluída' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('50 %').first()).toBeVisible();

  // Na lista, o curso fica em "Continuar" com 1 de 2 aulas.
  await page.goto('/conta/cursos');
  await expect(page.getByText('1 de 2 aulas concluídas').first()).toBeVisible();
});

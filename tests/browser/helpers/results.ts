import type { Page } from '@playwright/test';

// Existing content/security assertions now explicitly open the compact result view.
export async function showAllDetails(panel: Page) {
  await panel.getByRole('tab', { name: /^(Details|Detalhes)$/ }).click();
  await panel.getByRole('button', { name: /^(Expand visible|Expandir visíveis)$/ }).click();
}

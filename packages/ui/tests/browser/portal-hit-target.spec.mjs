import { expect, test } from 'playwright/test';

test('a filling portal host passes clicks through except on its interactive children', async ({ page }) => {
  await page.goto('/portal-hit-target');
  await expect(page.getByTestId('overlay-host')).toHaveCSS('pointer-events', 'none');
  await page.getByRole('button', { name: 'Screen action' }).click();
  await expect(page.getByTestId('counts')).toHaveText('1,0');
  await page.getByRole('button', { name: 'Overlay action' }).click();
  await expect(page.getByTestId('counts')).toHaveText('1,1');
});

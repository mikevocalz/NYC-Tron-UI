import { expect, test } from 'playwright/test';

test('the button owns a real minimum hit area, including compact and invalid requests', async ({ page }) => {
  await page.goto('/button-target');
  for (const [name, minimum] of [
    ['Small default', 44], ['Compact action', 44], ['Target floor', 44],
    ['Larger target', 52], ['Nonfinite target', 44],
  ]) {
    const button = page.getByRole('button', { name });
    await expect(button).toBeVisible();
    const bounds = await button.boundingBox();
    expect(bounds.width, name).toBeGreaterThanOrEqual(minimum);
    expect(bounds.height, name).toBeGreaterThanOrEqual(minimum);
  }
  expect((await page.getByRole('button', { name: 'Larger target' }).boundingBox()).width).toBeGreaterThanOrEqual(100);
  await page.getByRole('button', { name: 'Compact action' }).click({ position: { x: 1, y: 1 } });
  await expect(page.getByTestId('button-presses')).toHaveText('1');
});

test('unstyled drops the visual recipe but keeps target sizing, semantics and keyboard behavior', async ({ page }) => {
  await page.goto('/button-target');
  const plain = page.getByTestId('plain');
  const busy = page.getByTestId('busy');
  const custom = page.getByRole('button', { name: 'Custom action' });
  await expect(plain).toBeDisabled();
  await expect(plain).toHaveCSS('opacity', '1');
  await expect(plain).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(plain).toHaveCSS('border-top-width', '0px');
  await expect(plain).toHaveCSS('padding-top', '0px');
  await expect(plain).toHaveCSS('flex-direction', 'column');
  await expect(plain).toHaveCSS('min-height', '44px');
  await expect(plain.getByText('No recipe')).toHaveCSS('font-weight', '400');
  await expect(plain.getByTestId('plain-icon').locator('..')).not.toHaveClass(/items-center/);
  await expect(busy).toBeDisabled();
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await expect(busy.getByLabel('Loading')).toHaveCount(0);
  await busy.click({ force: true });
  await expect(page.getByTestId('button-presses')).toHaveText('0');

  await expect(custom).toHaveAttribute('data-testid', 'custom');
  await expect(custom).toHaveCSS('padding-left', '12px');
  await expect(custom.getByText('Visible title')).toHaveCSS('font-weight', '500');
  await expect(custom.getByTestId('custom-icon').locator('..')).toHaveClass(/self-end/);
  await page.getByRole('button', { name: 'Nonfinite target' }).focus();
  await page.keyboard.press('Tab');
  await expect(custom).toBeFocused();
  await expect(custom).not.toHaveCSS('box-shadow', 'none');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('button-presses')).toHaveText('1');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('button-presses')).toHaveText('2');
});

test('percentage minimums grow with their container and keep the target floor', async ({ page }) => {
  await page.goto('/button-target');
  const wide = page.getByRole('button', { name: 'Wide percentage target' });
  const narrow = page.getByRole('button', { name: 'Narrow percentage target' });
  await expect(wide).toHaveCSS('min-width', 'max(44px, 80%)');
  await expect(wide).toHaveCSS('min-height', 'max(44px, 80%)');
  expect(await wide.boundingBox()).toMatchObject({ width: 160, height: 96 });
  await expect(narrow).toHaveCSS('min-width', 'max(48px, 80%)');
  await expect(narrow).toHaveCSS('min-height', 'max(48px, 80%)');
  expect(await narrow.boundingBox()).toMatchObject({ width: 48, height: 48 });
  const calculated = page.getByRole('button', { name: 'Calculated target' });
  expect(await calculated.boundingBox()).toMatchObject({ width: 156, height: 64 });
});

for (const theme of ['light', 'dark']) {
  test(`stock Button variants meet 4.5:1 text contrast in ${theme}`, async ({ page }, testInfo) => {
    await page.goto(`/button-target?theme=${theme}`);
    const measured = {};
    for (const name of ['Small default', 'Secondary action', 'Ghost action', 'Danger action']) {
      const label = page.getByRole('button', { name }).getByText(name, { exact: true });
      const colors = await label.evaluate(node => {
        const foreground = getComputedStyle(node).color;
        for (let parent = node; parent; parent = parent.parentElement) {
          const background = getComputedStyle(parent).backgroundColor;
          if (background !== 'rgba(0, 0, 0, 0)' && background !== 'transparent') return { foreground, background };
        }
        throw new Error('No opaque background for the label');
      });
      const luminance = color => {
        const rgb = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
        if (!rgb) throw new Error(`Expected an opaque RGB color, got ${color}`);
        return rgb.slice(1).map(component => {
          const value = Number(component) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
      };
      const foreground = luminance(colors.foreground);
      const background = luminance(colors.background);
      const ratio = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      measured[name] = { ...colors, ratio };
      expect(ratio, name).toBeGreaterThanOrEqual(4.5);
    }
    await testInfo.attach('contrast', { contentType: 'application/json', body: JSON.stringify(measured) });
  });
}

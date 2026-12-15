import { expect, test } from 'playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/text-field-contract');
});

test('caller name and hint reach the input while visible field copy remains', async ({ page }) => {
  const input = page.getByTestId('receipt-email');
  await expect(input).toHaveAccessibleName('Email for receipts');
  await expect(input).toHaveAccessibleDescription('Use an inbox you can check.');
  await expect(page.getByText('Email', { exact: true })).toBeVisible();
  await expect(page.getByText('Your address is not shown on your profile.')).toBeVisible();

  const fallback = page.getByTestId('helper-only');
  await expect(fallback).toHaveAccessibleName('Account alias');
  await expect(fallback).toHaveAccessibleDescription('Use at least three letters.');
});

test('caller label and description references coexist with a field error', async ({ page }) => {
  const input = page.getByTestId('billing');
  await expect(input).toHaveAccessibleName('Billing reference');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription('Find it on your statement. Enter the full reference.');
  await expect(page.getByRole('alert')).toHaveText('Enter the full reference.');
});

test('className, inputClassName, style, testID and ref target the same input', async ({ page }) => {
  const input = page.getByTestId('receipt-email');
  await expect(input).toHaveJSProperty('tagName', 'INPUT');
  await expect(input).toHaveClass(/\btracking-wide\b/);
  await expect(input).toHaveClass(/\bfont-mono\b/);
  await expect(input).toHaveCSS('padding-top', '2px');
  await expect(input.locator('xpath=../..')).not.toHaveClass(/\btracking-wide\b/);
  await page.getByRole('button', { name: 'Focus receipt email' }).click();
  await expect(input).toBeFocused();
  await input.fill('name@example.com');
  await expect(input).toHaveValue('name@example.com');
});

for (const theme of ['light', 'dark']) {
  test(`field text meets 4.5:1 in the ${theme} test theme and Tab reaches the input`, async ({ page }) => {
    await page.goto(`/text-field-contract?theme=${theme}`);
    const field = page.getByTestId('receipt-email');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Focus receipt email' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    expect((await field.boundingBox()).height).toBeGreaterThanOrEqual(44);

    const samples = [
      ['input', field],
      ['label', page.getByText('Account alias', { exact: true })],
      ['helper', page.getByText('Use at least three letters.', { exact: true })],
      ['error', page.getByRole('alert')],
    ];
    for (const [kind, sample] of samples) {
      const ratio = await sample.evaluate(node => {
        const luminance = rgb => rgb.match(/\d+(?:\.\d+)?/g).slice(0, 3)
          .map(channel => Number(channel) / 255)
          .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
          .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
        let backdrop = node;
        while (backdrop && getComputedStyle(backdrop).backgroundColor === 'rgba(0, 0, 0, 0)') {
          backdrop = backdrop.parentElement;
        }
        if (!backdrop) throw new Error('Expected an opaque background in the test fixture');
        const fg = luminance(getComputedStyle(node).color);
        const bg = luminance(getComputedStyle(backdrop).backgroundColor);
        return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      });
      await test.info().attach(`${kind} contrast`, { body: ratio.toFixed(2), contentType: 'text/plain' });
      expect(ratio, `${theme} ${kind} contrast`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

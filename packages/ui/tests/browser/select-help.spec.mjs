import { expect, test } from "playwright/test";

test("the shared Select trigger keeps caller naming and the error description when styled", async ({ page }) => {
  await page.goto("/select-help");
  const trigger = page.getByRole("combobox", { name: "Travel mode" });
  await expect(trigger).toHaveAccessibleDescription("Select an available mode.");
  await expect(page.getByText("Transit", { exact: true })).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-invalid", "true");
  await expect(trigger).toHaveAttribute("data-testid", "transit-mode");
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("long Select keeps the active option visible without moving combobox focus", async ({ page }) => {
  await page.goto("/select-help");
  const trigger = page.getByRole("combobox", { name: "Station" });
  await trigger.focus();
  for (const [key, index] of [["ArrowDown", 36], ["Home", 0], ["End", 48], ["ArrowUp", 47]]) {
    await page.keyboard.press(key);
    const option = page.getByRole("option", { name: `Station ${index}`, exact: true });
    await expect(trigger).toHaveAttribute("aria-activedescendant", await option.getAttribute("id"));
    await expect(option).toBeInViewport({ ratio: 0.99 });
    await expect(trigger).toBeFocused();
  }
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveText(/Station 36/);
});

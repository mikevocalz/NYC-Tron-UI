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

import { test, expect } from "playwright/test";

test("calendar inputs remain civil, bounded, accessible, and disabled as requested", async ({ page }) => {
  await page.goto("/dashboard-controls");
  const date = page.getByTestId("visit-date");
  const time = page.getByTestId("visit-time");
  await expect(date).toHaveAttribute("type", "date");
  await expect(date).toHaveAccessibleName("Visit date");
  await expect(date).toHaveAttribute("min", "2026-12-01");
  await expect(date).toHaveAttribute("max", "2026-12-31");
  await expect(time).toHaveAttribute("type", "time");
  await expect(time).toHaveAccessibleName("Visit time");
  await date.fill("2026-11-30");
  await expect(page.getByText("2026-12-08 at 09:15")).toBeVisible();
  await date.fill("2026-12-31");
  await time.fill("23:59");
  await expect(page.getByText("2026-12-31 at 23:59")).toBeVisible();
  await expect(page.getByTestId("locked-date")).toBeDisabled();
});

test("the canonical divider and loading placeholder render without accidental accessibility semantics", async ({ page }) => {
  await page.goto("/dashboard-controls");
  await expect(page.getByTestId("date-divider")).toHaveCSS("height", "1px");
  await expect(page.getByTestId("date-divider")).toHaveCSS("margin-left", "8px");
  await expect(page.getByRole("separator")).toHaveCount(0);
  await expect(page.getByTestId("loading-placeholder")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByTestId("loading-placeholder")).toBeVisible();
});

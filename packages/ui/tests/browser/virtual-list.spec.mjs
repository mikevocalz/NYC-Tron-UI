import { expect, test } from "playwright/test";

const scrollTop = list => list.evaluate(node => node.scrollTop);

test("the public ref reaches distant rows without mounting every row", async ({ page }) => {
  await page.goto("/virtual-list");
  const list = page.getByRole("list", { name: "Activity records" });
  await expect(list).toHaveAttribute("data-testid", "activity");
  await expect(list).toHaveClass(/rounded-control/);
  await expect(list).toHaveCSS("height", "160px");
  await expect(list.getByText("Record 1", { exact: true })).toBeInViewport();
  await expect(list.getByText("Record 76", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Jump down the list" }).click();
  await expect.poll(() => scrollTop(list)).toBe(1800);
  await expect(list.getByText("Record 76", { exact: true })).toBeInViewport();
  expect(await list.getByRole("listitem").count()).toBeLessThan(100);
  await page.getByRole("button", { name: "Return to first row" }).click();
  await expect.poll(() => scrollTop(list)).toBe(0);
});

test("keyboard scrolling reaches the end and restores the start within the named viewport", async ({ page }) => {
  await page.goto("/virtual-list");
  const list = page.getByRole("list", { name: "Activity records" });
  await page.getByRole("button", { name: "Return to first row" }).focus();
  await page.keyboard.press("Tab");
  await expect(list).toBeFocused();
  await expect(list).toHaveCSS("outline-width", "2px");
  await page.keyboard.press("End");
  const last = list.getByRole("listitem").filter({ hasText: /^Record 1000$/ });
  await expect(last).toBeInViewport();
  await expect(last).toHaveAttribute("aria-posinset", "1000");
  await expect(last).toHaveAttribute("aria-setsize", "1000");
  expect(await list.getByRole("listitem").count()).toBeLessThan(100);
  await page.keyboard.press("Home");
  await expect.poll(() => scrollTop(list)).toBe(0);
  await expect(list.getByText("Record 1", { exact: true })).toBeInViewport();
});

test("unequal rows can be scrolled in measured mode without mounting the whole list", async ({ page }) => {
  await page.goto("/virtual-list?mixed");
  const list = page.getByRole("list", { name: "Activity records" });
  await expect(list.getByText("Record 1", { exact: true })).toHaveCSS("height", "24px");
  await expect(list.getByText("Record 2", { exact: true })).toHaveCSS("height", "72px");
  await list.focus();
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrollTop(list)).toBeGreaterThan(0);
  await expect(list.getByText("Record 6", { exact: true })).toBeInViewport();
  await expect(list.getByText("Record 1000", { exact: true })).toHaveCount(0);
  expect(await list.getByRole("listitem").count()).toBeLessThan(100);
});

test("changing row geometry clears stale measured frames before jumping to a distant offset", async ({ page }) => {
  await page.goto("/virtual-list?mixed");
  const list = page.getByRole("list", { name: "Activity records" });
  const jump = page.getByRole("button", { name: "Jump down the list" });
  const topRow = () => list.evaluate(node => {
    const top = node.getBoundingClientRect().top;
    return [...node.querySelectorAll("[role='listitem']")].find(row =>
      Math.abs(row.getBoundingClientRect().top - top) < 1)?.textContent;
  });
  await expect(list.getByText("Record 2", { exact: true })).toHaveCSS("height", "72px");
  await list.evaluate(node => { node.scrollTop = 96; });
  await expect.poll(() => scrollTop(list)).toBe(96);
  await expect(list.getByText("Record 6", { exact: true })).toBeInViewport();
  await page.getByRole("button", { name: "Use fixed rows", exact: true }).click();
  await expect(list.getByText("Record 2", { exact: true })).toHaveCSS("height", "24px");
  await jump.click();
  await expect.poll(() => scrollTop(list)).toBe(1200);
  await expect.poll(topRow).toBe("Record 51");

  await page.getByRole("button", { name: "Use taller fixed rows" }).click();
  await expect.poll(() => scrollTop(list)).toBe(0);
  await jump.click();
  await expect.poll(() => scrollTop(list)).toBe(1200);
  await expect.poll(topRow).toBe("Record 26");
});

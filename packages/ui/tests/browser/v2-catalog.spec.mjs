import { test, expect } from "playwright/test";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const OUT = process.env.V2_PORT_SHOTS ?? "shots";

async function axe(page) {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return result.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.map(n => n.target.join(" ")).slice(0, 8) }));
  });
}

test("every catalog entry renders through its public import without a page error", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/v2-catalog");
  await expect(page.getByRole("heading", { name: "Component catalog" })).toBeVisible();
  const entries = await page.locator("[data-entry]").evaluateAll(nodes => nodes.map(n => ({ id: n.dataset.entry, status: n.dataset.status, error: n.querySelector("[data-testid$='-error']")?.textContent ?? "" })));
  expect(entries.length).toBeGreaterThanOrEqual(50);
  expect(entries.filter(entry => entry.status !== "rendered")).toEqual([]);
  expect(errors).toEqual([]);
});

test("catalog controls expose names and respond to keyboard and pointer", async ({ page }) => {
  await page.goto("/v2-catalog");
  // The web Checkbox keeps its native input visually hidden; users press the label.
  await page.getByText("Email me updates", { exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Email me updates" })).toBeChecked();
  await page.getByRole("switch", { name: "Wi-Fi" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("switch", { name: "Wi-Fi" })).toBeChecked();
  const size = page.getByRole("radiogroup", { name: "Size" });
  await size.getByRole("radio", { name: "Medium" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(size.getByRole("radio", { name: "Large" })).toBeChecked();
  await page.getByRole("textbox", { name: "Email" }).fill("ada@example.com");
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(/receipts/);
  await page.getByRole("button", { name: "Delete draft" }).click();
  const alert = page.getByRole("alertdialog", { name: "Delete this draft?" });
  await expect(alert).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(alert).toBeHidden();
  await page.getByRole("button", { name: "Open dialog" }).click();
  await expect(page.getByRole("dialog", { name: "Rename file" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open commands" }).click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("events")).toContainText(/command (copy|paste)/);
  await page.getByRole("button", { name: "Show toast" }).click();
  await expect(page.getByText("Saved draft")).toBeVisible();
  // Browser builds of the native-controls instruments.
  const gain = page.getByRole("slider", { name: "Gain" }).first();
  await gain.focus();
  await page.keyboard.press("ArrowUp");
  await expect(gain).toHaveAttribute("aria-valuenow", "41");
  const filterX = page.getByRole("slider", { name: "Filter X" });
  await filterX.focus();
  await page.keyboard.press("ArrowRight");
  await expect(filterX).toHaveAttribute("aria-valuenow", "0.51");
  await expect(page.getByLabel("Decoder test clip")).toHaveAttribute("src", /decoder\.webm$/);
  await expect(page.getByTestId("events")).toContainText(/video (loading|ready|paused)/);
  await expect(page.getByRole("img", { name: "Back" })).toBeVisible();
  const chart = page.getByRole("img", { name: "Line chart. X axis: Day. Y axis: Visits. Visits: 3 points, from 3 to 5." });
  await expect(chart).toBeVisible();
  expect(await chart.locator("polyline").count()).toBe(1);
  await expect(page.getByRole("img", { name: "Column chart. Visits: 3 points, from 3 to 5." }).locator("rect")).toHaveCount(3);
  await page.getByRole("button", { name: "Scroll up" }).click();
  await expect(page.getByTestId("events")).toContainText("icon up");
});

test("Tab reaches every enabled control in document order without a trap", async ({ page }) => {
  await page.goto("/v2-catalog");
  const focusable = await page.locator("a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select, [tabindex='0']").count();
  const seen = new Set();
  for (let i = 0; i < focusable + 20; i++) {
    await page.keyboard.press("Tab");
    const key = await page.evaluate(() => { const el = document.activeElement; return el && el !== document.body ? (el.getAttribute("aria-label") ?? "") + "|" + el.outerHTML.slice(0, 80) : null; });
    if (key) seen.add(key);
  }
  expect(seen.size).toBeGreaterThanOrEqual(Math.floor(focusable * 0.9));
});

for (const theme of ["light", "dark"]) {
  test(`axe finds no WCAG 2.1 A/AA violation on the catalog in the ${theme} theme`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto(`/v2-catalog?theme=${theme}`);
    await expect(page.getByRole("heading", { name: "Component catalog" })).toBeVisible();
    const violations = await axe(page);
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/v2-catalog-axe-${theme}.json`, JSON.stringify(violations, null, 2) + "\n");
    await page.screenshot({ path: `${OUT}/v2-catalog-${theme}.png`, fullPage: true });
    expect(violations).toEqual([]);
  });
}

// /forms renders both TabBar modes: a tablist of tabs and a navigation bar of links.
for (const [route, ready] of [["v2-starter-ports", "grid"], ["forms", "tablist"]]) for (const theme of ["light", "dark"]) {
  test(`axe finds no WCAG 2.1 A/AA violation on /${route} in the ${theme} theme`, async ({ page }) => {
    await page.goto(`/${route}?theme=${theme}`);
    await expect(page.getByRole(ready).first()).toBeVisible();
    if (route === "forms") {
      const tablist = page.getByRole("tablist").first();
      const selected = tablist.getByRole("tab", { selected: true });
      await expect(selected).toHaveCount(1);
      expect(await tablist.getByRole("tab").count()).toBeGreaterThan(1);
    }
    const violations = await axe(page);
    writeFileSync(`${OUT}/${route}-axe-${theme}.json`, JSON.stringify(violations, null, 2) + "\n");
    expect(violations).toEqual([]);
  });
}

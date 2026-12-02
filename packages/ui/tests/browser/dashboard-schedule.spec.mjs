import { test, expect } from "playwright/test";

test("narrow agenda lists local resource times and calls host-owned controls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/dashboard-schedule?truncated");
  const calendar = page.getByRole("region", { name: "Calendar" });
  const east = calendar.getByRole("list", { name: "East" });
  await expect(east.getByRole("listitem")).toHaveCount(2);
  await expect(east.getByText("09:00–10:00")).toBeVisible();
  await expect(calendar.getByText("America/Los_Angeles")).toBeVisible();
  await expect(calendar.getByRole("status")).toHaveText("Some entries are not shown.");
  await expect(calendar.getByText("Held")).toBeVisible();
  expect(await page.locator("body").evaluate(el => el.scrollWidth)).toBe(320);
  await east.getByRole("button", { name: "Open Paper review" }).click();
  await calendar.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("Refreshes: 1; selected: alpha")).toBeVisible();
  await calendar.getByRole("button", { name: "Day 2; select next day" }).click();
  await expect(calendar.getByText("No entries for this day.")).toBeVisible();
  await expect(calendar.getByRole("list")).toHaveCount(0);
});

test("timeline preserves overlapping records in separate columns", async ({ page }) => {
  await page.setViewportSize({ width: 760, height: 900 });
  await page.goto("/dashboard-schedule");
  await page.getByRole("button", { name: "Toggle timeline" }).click();
  const timeline = page.getByRole("region", { name: "Schedule timeline" });
  const east = timeline.getByRole("list", { name: "East" });
  const first = await east.getByRole("listitem", { name: /Paper review, 09:00–10:00, Booked/ }).boundingBox();
  const second = await east.getByRole("listitem", { name: /Photo pickup, 09:15–10:15, Held/ }).boundingBox();
  expect(first.width).toBeCloseTo(second.width, 0);
  expect(first.x + first.width).toBeLessThanOrEqual(second.x + 1);
  expect(second.y - first.y).toBeCloseTo(15, 0);
  await expect(timeline.getByRole("list", { name: "West" }).getByText("Remote review")).toBeVisible();
  await expect(timeline.getByRole("button")).toHaveCount(0);
});

test("loading and failure do not show stale appointment records", async ({ page }) => {
  await page.goto("/dashboard-schedule?loading");
  await expect(page.getByRole("button", { name: "Refresh" })).toBeDisabled();
  await expect(page.getByText("Loading schedule…")).toBeVisible();
  await expect(page.getByRole("list")).toHaveCount(0);
  await page.goto("/dashboard-schedule?error");
  await expect(page.getByRole("alert")).toHaveText("Unable to fetch entries.");
  await expect(page.getByRole("button", { name: "Refresh" })).toBeEnabled();
  await expect(page.getByRole("list")).toHaveCount(0);
});

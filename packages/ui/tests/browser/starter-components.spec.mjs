import { test, expect } from "playwright/test";

test("OptionPicker keeps one keyboard stop and selects only enabled options", async ({ page }) => {
  await page.goto("/starter-components");
  const group = page.getByRole("radiogroup", { name: "Lighting" });
  const day = group.getByRole("radio", { name: "Daylight" });
  const night = group.getByRole("radio", { name: "Night" });
  const overcast = group.getByRole("radio", { name: "Overcast" });
  await expect(group).toHaveAccessibleDescription("For the preview only.");
  await expect(day).toHaveAccessibleDescription("Natural light · 12 p.m.");
  await expect(day).toHaveAttribute("tabindex", "0");
  await expect(day).toHaveAttribute("aria-checked", "false");
  await expect(night).toBeDisabled();
  await page.keyboard.press("Tab");
  await expect(day).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(overcast).toBeFocused();
  await expect(overcast).toHaveAttribute("aria-checked", "true");
  await expect(day).toHaveAttribute("tabindex", "-1");
  await page.keyboard.press("Home");
  await expect(day).toBeFocused();
  await expect(day).toHaveAttribute("aria-checked", "true");
});

test("list, error and disabled states use the same radio contract", async ({ page }) => {
  await page.goto("/starter-components?list&error&disabled");
  const group = page.getByRole("radiogroup", { name: "Lighting" });
  await expect(group).toHaveAccessibleDescription("Choose another light.");
  await expect(group).toHaveAttribute("aria-invalid", "true");
  for (const radio of await group.getByRole("radio").all()) await expect(radio).toBeDisabled();
});

test("StatusDot keeps its name or stays decorative, and SceneFrame clips at the app ratio", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/starter-components?theme=dark");
  const marker = page.getByRole("img", { name: "Connected" });
  await expect(marker).toBeVisible();
  await expect(marker).toHaveCSS("border-top-width", "5px");
  await expect(page.getByTestId("decorative-dot")).toHaveAttribute("aria-hidden", "true");
  const frame = page.getByTestId("frame");
  const { width, height } = await frame.boundingBox();
  expect(width / height).toBeCloseTo(4 / 3, 2);
  await expect(frame).toHaveCSS("overflow", "hidden");
  await expect(frame.getByText("Scene")).toBeVisible();
  expect(await page.locator("body").evaluate(element => element.scrollWidth)).toBe(320);
});

import { test, expect } from "playwright/test";
const button = (page, name) => page.getByRole("button", {name});
const inspect = page => page.evaluate(() => window.inspectSession());
async function closeScreen(page) {
  await button(page, "Close screen").click();
  await expect(page.getByText("Closed")).toBeVisible();
}

test("a late start is ended without notifying an unmounted screen", async ({page}) => {
  await page.goto("/spatial-lifecycle?case=pending");
  await button(page, "Enter VR").click();
  await expect(page.getByRole("status")).toHaveText("Starting…");
  await closeScreen(page);
  await page.evaluate(() => window.finishStart());
  await expect.poll(() => inspect(page)).toEqual({events:["start","end"],listeners:0});
});

test("an active session detaches before teardown", async ({page}) => {
  await page.goto("/spatial-lifecycle");
  await button(page, "Enter VR").click();
  await expect(button(page, "Exit VR")).toBeVisible();
  await closeScreen(page);
  await expect.poll(() => inspect(page)).toEqual({events:["start","active","end"],listeners:0});
});

test("a provider ending during subscription cannot reactivate the session", async ({page}) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/spatial-lifecycle?case=ended");
  await button(page, "Enter VR").click();
  await expect(page.getByRole("status")).toContainText("session ended");
  await expect(button(page, "Enter VR")).toBeEnabled();
  expect(await inspect(page)).toEqual({events:["start","inline"],listeners:0});
  expect(errors).toEqual([]);
});

test("denied entry keeps the inline app mounted and keyboard operable", async ({page}) => {
  await page.goto("/spatial-lifecycle?case=deny");
  await button(page, "Saved 0").click();
  await button(page, "Enter VR").press("Enter");
  await expect(page.getByRole("status")).toContainText("Could not start");
  await button(page, "Saved 1").press("Enter");
  await expect(button(page, "Saved 2")).toBeVisible();
});

test("a temporary exit failure leaves the exit button available for retry", async ({page}) => {
  await page.goto("/spatial-lifecycle?case=retry");
  await button(page, "Enter VR").click();
  await button(page, "Exit VR").click();
  await expect(page.getByRole("status")).toContainText("Try again");
  await button(page, "Exit VR").press("Enter");
  await expect(button(page, "Enter VR")).toBeEnabled();
  expect(await inspect(page)).toEqual({events:["start","active","rejected","end","inline"],listeners:0});
});

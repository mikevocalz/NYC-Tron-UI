import { test, expect } from "playwright/test";

const SHOTS = process.env.V2_PORT_SHOTS ?? "shots";

test("CalendarMonthGrid keeps one tab stop and follows the APG date grid keys", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const grid = page.getByRole("grid", { name: "December 2026" });
  await expect(grid).toBeVisible();
  await expect(page.getByRole("group", { name: "December 2026" })).toBeVisible();
  const today = grid.getByRole("gridcell", { name: "Thursday, December 3, 2026" });
  await expect(today).toHaveAttribute("aria-current", "date");
  await expect(today).toHaveAttribute("tabindex", "0");
  expect(await grid.locator('[tabindex="0"]').count()).toBe(1);
  await expect(grid.getByRole("columnheader", { name: "Sunday" })).toBeVisible();

  await page.getByRole("button", { name: "Next month" }).focus();
  await page.keyboard.press("Tab");
  await expect(today).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(grid.getByRole("gridcell", { name: "Friday, December 4, 2026" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(grid.getByRole("gridcell", { name: "Friday, December 11, 2026" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(grid.getByRole("gridcell", { name: "Sunday, December 6, 2026" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(grid.getByRole("gridcell", { name: "Saturday, December 12, 2026" })).toBeFocused();
  await page.keyboard.press("PageDown");
  const january = page.getByRole("grid", { name: "January 2027" });
  await expect(january.getByRole("gridcell", { name: "Tuesday, January 12, 2027" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("date-result")).toHaveText("Chosen: 2027-01-12");
  await expect(january.getByRole("gridcell", { name: "Tuesday, January 12, 2027" })).toHaveAttribute("aria-selected", "true");

  // Bounds: PageDown twice clamps to the maximum, and Next month disables.
  await page.keyboard.press("PageDown");
  await expect(page.getByRole("grid", { name: "February 2027" }).getByRole("gridcell", { name: "Wednesday, February 10, 2027" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Next month" })).toBeDisabled();
  await expect(page.getByRole("grid", { name: "February 2027" }).getByRole("gridcell", { name: "Thursday, February 11, 2027" })).toHaveAttribute("aria-disabled", "true");
});

test("CalendarMonthGrid flips horizontal arrows in RTL and honours the week start", async ({ page }) => {
  await page.goto("/v2-starter-ports?rtl&monday");
  const grid = page.getByRole("grid", { name: "December 2026" });
  const headers = await grid.getByRole("columnheader").evaluateAll(nodes => nodes.map(n => n.getAttribute("aria-label")));
  expect(headers[0]).toBe("Monday");
  await grid.getByRole("gridcell", { name: "Thursday, December 3, 2026" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(grid.getByRole("gridcell", { name: "Friday, December 4, 2026" })).toBeFocused();
  await page.keyboard.press("Home");
  // Focus on a neighbouring month's day shows that month, as in the APG date grid.
  await expect(page.getByRole("grid", { name: "November 2026" }).getByRole("gridcell", { name: "Monday, November 30, 2026" })).toBeFocused();
});

test("Pagination reports the range, guards the ends and changes page size", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const nav = page.getByRole("navigation", { name: "Pagination" });
  await expect(nav.getByText("Showing 1–25 of 1,204")).toBeVisible();
  await expect(nav.getByRole("button", { name: "Previous" })).toBeDisabled();
  await nav.getByRole("button", { name: "Next" }).focus();
  await page.keyboard.press("Enter");
  await expect(nav.getByText("Showing 26–50 of 1,204")).toBeVisible();
  await expect(nav.getByRole("button", { name: "Previous" })).toBeEnabled();
  await nav.getByRole("combobox", { name: "Rows per page" }).click();
  await page.getByRole("option", { name: "100" }).click();
  await expect(nav.getByText("Showing 1–100 of 1,204")).toBeVisible();
  await page.goto("/v2-starter-ports?compact");
  await expect(page.getByRole("navigation", { name: "Pagination" }).getByText("Page 1 of 49")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Rows per page" })).toHaveCount(0);
});

test("ToggleChip is a pressed-state button that Space and Enter toggle", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const chip = page.getByRole("button", { name: "Videos" });
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await chip.focus();
  await page.keyboard.press("Space");
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Enter");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
});

test("FilterBar removes chips by name, adds and clears", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const group = page.getByRole("group", { name: "Filters" });
  await expect(group.getByRole("listitem")).toHaveCount(2);
  await group.getByRole("button", { name: "Remove filter Status: Pending" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("filter-result")).toHaveText("1 filters");
  await group.getByRole("button", { name: "Add filter" }).click();
  await expect(group.getByText("Owner: Team 1")).toBeVisible();
  await group.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByTestId("filter-result")).toHaveText("0 filters");
  await expect(group.getByRole("button", { name: "Clear all" })).toHaveCount(0);
});

test("LinkButton is a real link with Button's target size", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const primary = page.getByRole("link", { name: "Open orders" });
  await expect(primary).toHaveAttribute("href", "/v2-starter-ports?orders");
  expect(await primary.evaluate(node => node.tagName)).toBe("A");
  const box = await primary.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  const external = page.getByRole("link", { name: "Help center" });
  await expect(external).toHaveAttribute("target", "_blank");
  await expect(external).toHaveAttribute("rel", "noopener noreferrer");
  await page.getByRole("link", { name: "Read the policy" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("link-result")).toHaveText("Inline presses: 1");
  await primary.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?orders$/);
});

test("Collapsible exposes expanded state and keeps closed content's state", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const toggle = page.getByRole("button", { name: "Shipping notes" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("textbox", { name: "Note" })).toBeHidden();
  const controls = await toggle.getAttribute("aria-controls");
  expect(controls).toBeTruthy();
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("textbox", { name: "Note" }).fill("Leave at the desk");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(page.getByRole("textbox", { name: "Note" })).toHaveValue("Leave at the desk");
  expect(await page.locator(`[id="${controls}"]`).count()).toBe(1);
});

test("Timestamp and MaskedValue expose readable names", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const relative = page.getByTestId("relative-time");
  await expect(relative).toHaveText("2 hours ago");
  expect((await relative.getAttribute("aria-label")).replace(/[  ]/g, " ")).toBe("2 hours ago, Dec 3, 2026, 1:00 PM");
  expect((await page.getByTestId("absolute-time").innerText()).replace(/[  ]/g, " ")).toBe("Dec 3, 2026, 3:00 PM");
  await expect(page.getByText("Card number: •••• 4242").or(page.getByLabel("Card number: •••• 4242"))).toBeVisible();
  await page.getByRole("button", { name: "Show Card number" }).click();
  await expect(page.getByLabel("Card number: 4242 4242 4242 4242")).toBeVisible();
  await page.getByRole("button", { name: "Hide Card number" }).click();
  await expect(page.getByRole("button", { name: "Show Card number" })).toBeVisible();
});

test("the semantic table renders real table elements with headers and caption", async ({ page }) => {
  await page.goto("/v2-starter-ports");
  const table = page.getByRole("table", { name: "Open orders" });
  await expect(table).toBeVisible();
  expect(await table.evaluate(node => node.tagName)).toBe("TABLE");
  await expect(table.getByRole("columnheader", { name: "Customer" })).toBeVisible();
  await expect(table.getByRole("rowheader", { name: "1042" })).toBeVisible();
  await expect(table.getByRole("row", { name: /Grace Hopper/ })).toBeVisible();
  await expect(table.getByRole("cell", { name: "$64.50" })).toBeVisible();
  expect(await table.locator("th[scope=col]").count()).toBe(3);
});

for (const theme of ["light", "dark"]) {
  test(`v2 ports render in the ${theme} theme without overflow at 390px`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1800 });
    await page.goto(`/v2-starter-ports?theme=${theme}`);
    await expect(page.getByRole("grid", { name: "December 2026" })).toBeVisible();
    expect(await page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
    const surface = await page.getByTestId("month").evaluate(node => getComputedStyle(node).backgroundColor);
    expect(surface).toBe(theme === "dark" ? await page.evaluate(() => {
      const probe = document.createElement("div"); probe.style.color = getComputedStyle(document.documentElement).getPropertyValue("--color-surface-raised");
      document.body.append(probe); const color = getComputedStyle(probe).color; probe.remove(); return color;
    }) : "rgb(255, 255, 255)");
    await page.screenshot({ path: `${SHOTS}/v2-starter-ports-${theme}-390.png`, fullPage: true });
  });
}

test("Checklist names its statuses without relying on color and keeps details keyboard operable", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const checks=page.getByRole("list",{name:"Release checks"});
  await expect(checks.getByRole("listitem")).toHaveCount(3);
  await expect(checks.getByText("Passing",{exact:true})).toBeVisible();
  await expect(checks.getByText("Failing (2)",{exact:true})).toBeVisible();
  await expect(checks.getByText("Unavailable: No device",{exact:true})).toBeVisible();
  await checks.getByRole("link",{name:"Open failed checks"}).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?failed$/);
});

test("VirtualList windows a large collection, names its region and shows empty content", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const list=page.getByRole("list",{name:"Recent records",exact:true});
  await expect(list.getByText("Record 1",{exact:true})).toBeVisible();
  const first=list.getByRole("listitem").filter({hasText:/^Record 1$/});
  await expect(first).toHaveAttribute("aria-posinset","1");
  await expect(first).toHaveAttribute("aria-setsize","1000");
  expect(await list.getByRole("listitem").count()).toBeLessThan(100);
  await list.scrollIntoViewIfNeeded();
  await list.focus();
  await expect(list).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => list.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await expect(list.getByText("Record 200",{exact:true})).toHaveCount(0);
  await expect(page.getByRole("list",{name:"No recent records",exact:true}).getByText("No new records")).toBeVisible();
});

test("semantic form submits by Enter or button and labels the input", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const form=page.getByRole("form",{name:"Shipping preferences"});
  const group=form.getByRole("group",{name:"Delivery contact"});
  const input=group.getByRole("textbox",{name:"Contact name"});
  expect(await form.evaluate(el=>el.tagName)).toBe("FORM");
  expect(await group.evaluate(el=>el.tagName)).toBe("FIELDSET");
  await group.locator("label").click();
  await expect(input).toBeFocused();
  await input.fill("Mike");
  await input.press("Enter");
  await expect(page.getByTestId("submit-count")).toHaveText("1");
  await group.getByRole("button",{name:"Save delivery"}).click();
  await expect(page.getByTestId("submit-count")).toHaveText("2");
  const disabled=page.getByRole("button",{name:"Unavailable save"});
  await expect(disabled).toBeDisabled();
  await disabled.evaluate(button=>button.click());
  await expect(page.getByTestId("submit-count")).toHaveText("2");
  await expect(page).toHaveURL(/\/v2-starter-ports$/);
});

test("Timeline preserves event order and gives relative time an absolute label", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const history=page.getByRole("list",{name:"Order activity"});
  const rows=history.getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).getByText("Order received")).toBeVisible();
  await expect(rows.nth(1).getByText("Order packed")).toBeVisible();
  await expect(rows.nth(0).getByText("2 hours ago")).toHaveAttribute("aria-label",/Dec 3, 2026/);
  await expect(page.getByRole("list",{name:"No activity",exact:true}).getByText("No activity yet")).toBeVisible();
  await history.getByRole("link",{name:"Open order event"}).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?event$/);
});

test("CircularProgress renders the clamped value and a themed ring", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const progress=page.getByRole("progressbar",{name:"Import progress"});
  await expect(progress).toHaveAttribute("aria-valuemin","10");
  await expect(progress).toHaveAttribute("aria-valuemax","30");
  await expect(progress).toHaveAttribute("aria-valuenow","15");
  await expect(progress).toHaveAttribute("aria-valuetext","25%");
  const ring=progress.locator("div[aria-hidden=true]").first();
  expect(await ring.evaluate(node=>getComputedStyle(node).backgroundImage)).toMatch(/conic-gradient.*25%/);
  await expect(page.getByRole("progressbar",{name:"Upload progress"})).toHaveAttribute("aria-valuenow","100");
  await page.emulateMedia({forcedColors:"active"});
  await expect(ring).toBeHidden();
  await expect(progress.getByText("Import progress: 25%",{exact:true})).toBeVisible();
});

test("Image and Photo reserve layout and expose meaningful or decorative semantics", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const photo=page.getByRole("img",{name:"Showroom photo"});
  await expect(photo).toBeVisible();
  const box=await photo.boundingBox();
  expect(box?.width).toBeCloseTo(120);
  expect(box?.height).toBeCloseTo(90);
  await expect(page.getByRole("img",{name:"Unavailable swatch"}).getByText("Preview unavailable")).toBeVisible();
  await expect(page.getByTestId("decorative-image")).toHaveAttribute("aria-hidden","true");
  await expect(photo.locator("img")).toHaveAttribute("data-nimg","fill");
  await expect(photo.locator("img")).toHaveJSProperty("naturalWidth",1);
});

test("CopyButton writes on demand and reports refusal without exposing the value", async ({page,context}) => {
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.goto("/v2-starter-ports");
  await page.getByRole("button",{name:"Copy order reference"}).click();
  await expect(page.getByTestId("copy-order").getByRole("status")).toHaveText("Copied");
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe("fixture-order-52");
  await page.getByRole("button",{name:"Try copy without access"}).click();
  await expect(page.getByTestId("copy-blocked").getByRole("status")).toHaveText("Couldn't copy. Select the text and copy it.");
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe("fixture-order-52");
});

test("NotificationPreview is a named picture, not a live notification", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const item=page.getByRole("img",{name:"Atelier. Now. Reservation confirmed. Your showroom visit is booked."});
  await expect(item).toBeVisible();
  await expect(item.getByRole("button")).toHaveCount(0);
});

test("YearGrid keyboard selection respects both bounds without implicitly choosing a year", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const decade=page.getByRole("combobox",{name:"Choose a decade"});
  await decade.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option",{name:"1998–1999"})).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("selected-year")).toHaveText("No year selected");
  const years=page.getByRole("combobox",{name:"Years in 1990"});
  await years.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option")).toHaveCount(2);
  await expect(page.getByRole("option",{name:"1998",exact:true})).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("selected-year")).toHaveText("1999");
});

test("CalendarMonthGrid keeps a single enabled tab stop as bounds tighten and reopen", async ({page}) => {
  await page.goto("/v2-starter-ports");
  const grid = page.getByTestId("month");
  const stop = grid.locator('[role="gridcell"][tabindex="0"]');
  await expect(stop).toHaveAccessibleName(/December 3, 2026/);
  await page.evaluate(() => window.setCalendarBounds("2026-12-10", "2027-02-10"));
  await expect(stop).toHaveAccessibleName(/December 10, 2026/);
  await page.getByRole("button", { name: "Next month" }).focus();
  await page.keyboard.press("Tab");
  await expect(stop).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("date-result")).toHaveText("Chosen: 2026-12-10");
  await page.evaluate(() => window.setCalendarBounds("2026-11-01", "2026-11-25"));
  await expect(stop).toHaveAccessibleName(/November 25, 2026/);
  await expect(stop).toBeEnabled();
  await page.evaluate(() => window.setCalendarBounds("2026-11-01", "2027-02-10"));
  await expect(stop).toHaveAccessibleName(/November 25, 2026/);
  await expect(page.getByTestId("date-result")).toHaveText("Chosen: 2026-12-10");
});

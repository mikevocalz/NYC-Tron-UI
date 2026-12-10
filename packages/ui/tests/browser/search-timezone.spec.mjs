import {test,expect} from "playwright/test";

test("controlled search echoes instantly and submits/clears without a stale request",async({page})=>{
  await page.clock.install({time:new Date(0)});
  await page.goto("/search-timezone");
  // Keep runner delays between browser actions out of the debounce interval.
  await page.clock.pauseAt(new Date(600_000));
  const field=page.getByRole("searchbox",{name:"Catalog search"});
  const events=page.getByTestId("search-events");
  await field.fill("obsolete");
  await page.clock.runFor(249);
  await expect(events).toHaveText("No requests");
  await field.fill("sofa");
  await expect(field).toHaveValue("sofa");
  await field.press("Enter");
  await expect(events).toHaveText("sofa | submit sofa");
  await page.clock.runFor(300);
  await expect(events).toHaveText("sofa | submit sofa");
  await field.fill("cancel me");
  await page.clock.runFor(249);
  await page.getByRole("button",{name:"Clear search"}).click();
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  await expect(events).toHaveText("sofa | submit sofa | clear");
  await page.clock.runFor(300);
  await expect(events).toHaveText("sofa | submit sofa | clear");
});

test("searchable time zones preserve IDs and a retained selection is not a match",async({page})=>{
  await page.goto("/search-timezone");
  const search=page.getByRole("searchbox",{name:"Search time zones"});
  const select=page.getByRole("combobox",{name:"Time zone"});
  await expect(select).toContainText("US/Eastern");
  await search.fill("zzzz");
  await expect(page.getByRole("status")).toHaveText("No matching time zones");
  await expect(select).toContainText("US/Eastern");
  await search.fill("nueva");
  await expect(page.getByRole("status")).toHaveCount(0);
  await select.click();
  await page.getByRole("option",{name:"Nueva York"}).click();
  await expect(page.getByTestId("selected-zone")).toHaveText("America/New_York");
});

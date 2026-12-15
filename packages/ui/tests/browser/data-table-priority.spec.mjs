import {test,expect} from "playwright/test";

test("DataTable reveals grouped priority columns at measured pane transitions",async({page})=>{
  await page.goto("/data-table-priority");
  for(const field of ["Natural ash","Available","SKU 123"])await expect(page.getByText(field,{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"640",exact:true}).click();
  await expect(page.getByText("Natural ash",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"759",exact:true}).click();
  await expect(page.getByText("Available",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"760",exact:true}).click();
  await expect(page.getByText("Available",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"879",exact:true}).click();
  await expect(page.getByText("SKU 123",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"880",exact:true}).click();
  await expect(page.getByText("SKU 123",{exact:true})).toBeVisible();
});

test("DataTable keeps a real current record link separate from card details",async({page})=>{
  await page.goto("/data-table-priority?cards");
  await expect(page.getByText("Natural ash",{exact:true})).toBeVisible();
  await expect(page.getByText("SKU 123",{exact:true})).toBeHidden();
  const details=page.getByRole("button",{name:"Details: View Chair"});
  const link=page.getByRole("link",{name:"View Chair"});
  await expect(link).toHaveAttribute("href","/data-table-priority?record=chair");
  await expect(link).toHaveAttribute("aria-current","page");
  expect(await link.evaluate(node=>node.tagName)).toBe("A");
  await expect(link.locator("button")).toHaveCount(0);
  await details.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("aria-expanded","true");
  await expect(page.getByText("SKU 123",{exact:true})).toBeVisible();
  await expect(page).toHaveURL(/\?cards$/);
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("destination")).toHaveText("chair");
});

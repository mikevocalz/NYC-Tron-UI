import {test,expect} from "playwright/test";

test("dashboard actions use stable IDs, preserve off-page relationships and announce order",async({page})=>{
  await page.goto("/dashboard-actions-range");
  const owners=page.getByRole("list",{name:"Owners"});
  await owners.getByRole("button",{name:"Select Ari"}).click();
  const query=page.getByRole("textbox",{name:"Owners: Find records"});
  await query.fill("Bailey");
  await expect(page.getByTestId("related-ids")).toHaveText("a");
  await expect(owners.getByRole("button",{name:"Select Bailey"})).toBeDisabled();
  await query.fill("");
  await owners.getByRole("button",{name:"Remove Ari"}).click();
  await expect(page.getByTestId("related-ids")).toHaveText("None selected");
  await expect(owners.getByRole("button",{name:"Select Casey"})).toBeDisabled();

  const order=page.getByRole("list",{name:"Order"});
  await expect(order.getByRole("button",{name:"Move up: Ari"})).toBeDisabled();
  await order.getByRole("button",{name:"Move down: Ari"}).press("Enter");
  await expect(order.getByRole("listitem").first()).toContainText("Bailey");
  await expect(page.getByRole("status").filter({hasText:"Ari moved"})).toHaveText("Ari moved to position 2 of 3");

  const transfers=page.getByRole("list",{name:"Transfers"});
  await expect(transfers.getByText("Uploading: 62%")).toBeVisible();
  await transfers.getByRole("button",{name:"Retry Brief.pdf"}).click();
  await expect(transfers.getByText("Queued")).toBeVisible();
  await transfers.getByRole("button",{name:"Cancel Report.csv"}).click();
  await expect(transfers.getByText("Canceled")).toBeVisible();
  await transfers.getByRole("button",{name:"Remove Report.csv"}).click();
  await expect(transfers.getByText("Report.csv")).toHaveCount(0);
});

test("date range validates bounds, controls real date inputs, and clears without a UTC conversion",async({page})=>{
  await page.goto("/dashboard-actions-range");
  const start=page.getByTestId("dates-start"),end=page.getByTestId("dates-end");
  const value=page.getByTestId("range-value");
  await expect(start).toHaveAttribute("type","date");
  await expect(end).toBeDisabled();
  await expect(page.getByRole("button",{name:"Outside bounds"})).toBeDisabled();
  await page.getByRole("button",{name:"Launch week"}).click();
  await expect(value).toHaveText("2026-10-03 / 2026-10-10");
  await expect(end).toHaveAttribute("min","2026-10-03");
  await expect(start).toHaveAttribute("max","2026-10-10");
  await end.fill("2026-10-13");
  await expect(value).toHaveText("2026-10-03 / 2026-10-13");
  await page.getByRole("button",{name:"Clear date range"}).click();
  await expect(value).toHaveText("No range");
  await expect(end).toBeDisabled();
});

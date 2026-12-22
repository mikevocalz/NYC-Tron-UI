import {test,expect} from "playwright/test";

test("routed split, inline aliases, column commands and inspector dismissal", async ({page})=>{
  await page.goto("/split-navigation");
  const text = value => page.getByText(value,{exact:true});
  for(const value of ["Directory","Records","Active route","Inline list","Inline detail"])
    await expect(text(value)).toBeVisible();
  await text("Resize").click();
  await expect(text("Directory")).toBeHidden();
  await text("Show directory").click();
  await expect(text("Directory")).toBeVisible();
  await expect(text("Active route")).toBeHidden();
  await text("Show route").click();
  await text("Inspect").click();
  await expect(text("Audit panel")).toBeVisible();
  await page.getByRole("button",{name:"Close inspector",exact:true}).click();
  await expect(text("Closed")).toBeVisible();
  await expect(text("Audit panel")).toBeHidden();
  await text("Resize").click();
  await expect(text("Records")).toBeVisible();
  await expect(text("Active route")).toHaveCount(1);
});

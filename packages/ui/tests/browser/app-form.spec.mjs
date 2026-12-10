import {test,expect} from "playwright/test";

test("packed typed forms keep field errors, checkbox values and pending submit in one store",async({page})=>{
  await page.goto("/app-form");
  const name=page.getByRole("textbox",{name:"Profile name"});
  const save=page.getByRole("button",{name:"Save profile",exact:true});
  await name.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByText("Name is required.",{exact:true})).toBeVisible();
  await expect(save).toBeDisabled();
  await name.fill("Morgan");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Name is required.",{exact:true})).toHaveCount(0);
  await page.getByText("Send notifications",{exact:true}).click();
  await expect(page.getByRole("checkbox",{name:"Send notifications"})).toBeChecked();
  await page.getByRole("switch",{name:"Email reminders"}).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("switch",{name:"Email reminders"})).toBeChecked();
  await page.getByRole("combobox",{name:"Plan"}).click();
  await page.getByRole("option",{name:"Plus"}).click();
  await page.getByRole("textbox",{name:"Notes"}).fill("Near the lift");
  await save.click();
  await expect(save).toBeDisabled();
  await expect(page.getByTestId("submit-count")).toHaveText("1");
  await page.getByRole("button",{name:"Complete fixture submit"}).click();
  await expect(page.getByTestId("submit-receipt")).toHaveText("Saved Morgan: notifications on, reminders on, plus, Near the lift");
  await expect(save).toBeEnabled();
});

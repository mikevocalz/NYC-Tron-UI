import {expect,test} from "playwright/test";

async function clickCorner(page,target){
  const box=await target.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await page.mouse.click(box.x+2,box.y+2);
}

test("the icon-only switch uses its whole 44px target, with one keyboard input",async({page})=>{
  await page.goto("/choice-controls");
  const box=page.getByTestId("switch-zone");
  const control=box.getByRole("switch",{name:"Delivery notifications"});
  await expect(control).not.toBeChecked();
  await clickCorner(page,box);
  await expect(control).toBeChecked();
  await expect(page.getByTestId("switch-requests")).toHaveText("1");
  await expect(control).toBeFocused();
  await control.press("Space");
  await expect(control).not.toBeChecked();
  await expect(page.getByTestId("switch-requests")).toHaveText("2");
  const graphic=await box.boundingBox();
  await page.mouse.click(graphic.x+graphic.width/2,graphic.y+graphic.height/2);
  await expect(control).toBeChecked();
  await expect(page.getByTestId("switch-requests")).toHaveText("3");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("checkbox",{name:"All delivery updates"})).toBeFocused();
});

test("the checkbox target includes the margin, clears mixed on activation, and never activates when disabled",async({page})=>{
  await page.goto("/choice-controls");
  const box=page.getByTestId("checkbox-zone");
  const check=box.getByRole("checkbox",{name:"All delivery updates"});
  await expect(check).toHaveAttribute("aria-checked","mixed");
  await clickCorner(page,box);
  await expect(check).toBeChecked();
  await expect(check).not.toHaveAttribute("aria-checked","mixed");
  expect(await check.evaluate(input=>input.indeterminate)).toBe(false);
  await expect(check).toBeFocused();
  await expect(page.getByTestId("checkbox-requests")).toHaveText("1");
  await check.press("Space");
  await expect(check).not.toBeChecked();
  await expect(page.getByTestId("checkbox-requests")).toHaveText("2");
  await clickCorner(page,page.getByTestId("disabled-checkbox-zone"));
  await expect(page.getByRole("checkbox",{name:"Unavailable updates"})).toBeDisabled();
  await expect(page.getByTestId("checkbox-requests")).toHaveText("2");
});

test("RadioGroup respects an explicit name and still follows the keyboard path",async({page})=>{
  await page.goto("/choice-controls");
  const group=page.getByRole("radiogroup",{name:"Choose delivery speed",exact:true});
  await expect(group).toBeVisible();
  await expect(group.getByText("Delivery speed",{exact:true})).toBeVisible();
  await expect(page.getByRole("radiogroup",{name:"Collection point",exact:true})).toBeVisible();
  await expect(page.getByRole("radiogroup",{name:"Choose a safe place",exact:true})).toBeVisible();
  await expect(page.getByRole("radiogroup",{name:"Decide delivery access",exact:true})).toBeVisible();
  const standard=group.getByRole("radio",{name:"Standard"});
  const express=group.getByRole("radio",{name:"Express"});
  await standard.focus();
  await standard.press("ArrowDown");
  await expect(express).toBeFocused();
  await expect(express).toHaveAttribute("aria-checked","true");
  await expect(express).toHaveAccessibleDescription("Arrives in one business day");
  await expect(standard).toHaveAttribute("tabindex","-1");
});

import {test,expect} from "playwright/test";

test("currency renders a localized draft, rejects excess precision, publishes exact minor units and clears",async({page})=>{
  await page.goto("/commerce-inputs");
  const amount=page.getByRole("textbox",{name:"Amount in EUR"});
  const otp=page.getByRole("textbox",{name:"Security code"});
  await expect(amount).toHaveValue("123,45");
  await expect(amount).toHaveAttribute("inputmode","decimal");
  await amount.fill("0,001");
  await expect(page.getByTestId("valid")).toHaveText("false");
  await expect(page.getByTestId("value")).toHaveText("12345");
  await otp.focus();
  await expect(amount).toHaveAttribute("aria-invalid","true");
  await expect(amount).toHaveAccessibleDescription("Enter at most two decimal places");
  await expect(amount).toHaveValue("0,001");
  await amount.fill("900719925474099312345,6");
  await expect(page.getByTestId("valid")).toHaveText("true");
  await expect(page.getByTestId("value")).toHaveText("90071992547409931234560");
  await expect(amount).toHaveValue("900719925474099312345,6");
  await otp.focus();
  await expect(amount).toHaveValue("900719925474099312345,60");
  await expect(page.getByTestId("value")).toHaveText("90071992547409931234560");
  await amount.fill("");
  await otp.focus();
  await expect(page.getByTestId("value")).toHaveText("empty");
});

test("OTP fields preserve zeroes, normalize a full browser paste, and expose one autofill target",async({page,context})=>{
  await page.goto("/commerce-inputs");
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  const otp=page.getByRole("textbox",{name:"Security code"});
  await expect(otp).toHaveCount(1);
  await expect(otp).toHaveAttribute("autocomplete","one-time-code");
  await expect(otp).toHaveAttribute("inputmode","numeric");
  await expect(otp).toHaveAccessibleDescription("Use all six digits");
  await page.evaluate(()=>navigator.clipboard.writeText("０１-２３ 456"));
  await otp.focus();
  // ControlOrMeta is Meta on macOS and Control elsewhere, so the paste lands on every host.
  await page.keyboard.press("ControlOrMeta+V");
  await expect(otp).toHaveValue("012345");
  await otp.press("Backspace");
  await expect(otp).toHaveValue("01234");
  await otp.press("A");
  await expect(otp).toHaveValue("01234");
});

test("avatar keeps its accessible name when the photo fails and supports decoration",async({page})=>{
  await page.goto("/commerce-inputs");
  const avatar=page.getByRole("img",{name:"Ada Lovelace"});
  await expect(avatar).toHaveText("AL");
  await expect(page.getByTestId("avatar")).toHaveAccessibleName("Ada Lovelace");
  await expect(page.getByTestId("decorative-avatar")).toHaveAttribute("aria-hidden","true");
  await expect(page.getByRole("img",{name:"Katherine Johnson"})).toHaveCount(0);
});

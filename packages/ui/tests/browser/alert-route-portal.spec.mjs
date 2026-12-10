import {expect,test} from "playwright/test";

test("a root-owned confirmation uses the modal route's host and falls back after it unregisters",async({page})=>{
  await page.goto("/alert-route-portal");
  const alerts=page.locator('[role="alertdialog"]');
  const confirmation=page.getByRole("alertdialog",{name:"Delete this draft?"});
  const cancel=confirmation.getByRole("button",{name:"Cancel"});

  await expect(page.getByTestId("root-confirmation-host")).toHaveCount(1);
  await expect(page.getByTestId("route-confirmation-host")).toHaveCount(0);
  await page.getByRole("button",{name:"Open document route"}).click();
  await expect(page.getByTestId("route-confirmation-host")).toHaveCount(1);

  const routeOpener=page.getByRole("button",{name:"Request delete from route"});
  await routeOpener.click();
  await expect(alerts).toHaveCount(1);
  await expect(confirmation).toHaveAccessibleDescription("The document route owns this confirmation.");
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(alerts).toHaveCount(0);
  await expect(page.getByTestId("cancel-count")).toHaveText("1");
  await expect(page.getByTestId("confirm-count")).toHaveText("0");
  await expect(page.getByText("Document route",{exact:true})).toBeVisible();
  await expect(routeOpener).toBeFocused();

  await page.getByRole("button",{name:"Close document route"}).click();
  await expect(page.getByTestId("route-confirmation-host")).toHaveCount(0);
  await expect(alerts).toHaveCount(0);
  await expect(page.getByTestId("cancel-count")).toHaveText("1");

  const rootOpener=page.getByRole("button",{name:"Request delete from root"});
  await rootOpener.click();
  await expect(alerts).toHaveCount(1);
  await expect(confirmation).toHaveAccessibleDescription("The root owns this confirmation.");
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(alerts).toHaveCount(0);
  await expect(page.getByTestId("cancel-count")).toHaveText("2");
  await expect(page.getByTestId("confirm-count")).toHaveText("0");
  await expect(rootOpener).toBeFocused();
});

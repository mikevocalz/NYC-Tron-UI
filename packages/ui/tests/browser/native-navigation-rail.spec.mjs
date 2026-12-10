import { expect, test } from "playwright/test";

const rail=page=>page.getByRole("tablist");
const item=(page,name)=>rail(page).getByRole("tab",{name,exact:true});
const requests=page=>page.getByTestId("native-rail-requests");

test("native rail web export has one vertical Tab stop with manual activation in RTL",async({page})=>{
 await page.goto("/native-navigation-rail?dir=rtl");
 const home=item(page,"Home"),search=item(page,"Search"),help=item(page,"Help");
 await expect(rail(page)).toHaveAttribute("aria-orientation","vertical");
 await expect(rail(page).locator('[tabindex="0"]')).toHaveCount(1);
 await page.getByRole("button",{name:"Before rail"}).focus();
 await page.keyboard.press("Tab");
 await expect(home).toBeFocused();
 await page.keyboard.press("ArrowDown");
 await expect(search).toBeFocused();
 await expect(search).toHaveAttribute("tabindex","0");
 await expect(home).toHaveAttribute("aria-selected","true");
 await expect(requests(page)).toHaveText("None");
 await page.keyboard.press("ArrowLeft");
 await expect(search).toBeFocused();
 await page.keyboard.press("Enter");
 await expect(search).toHaveAttribute("aria-selected","true");
 await expect(requests(page)).toHaveText("search");
 await page.keyboard.press("End");
 await expect(help).toBeFocused();
 await expect(help).toBeInViewport();
 expect(await rail(page).evaluate(node=>node.scrollTop)).toBeGreaterThan(0);
 await page.keyboard.press("Space");
 await expect(requests(page)).toHaveText("search, help");
 await expect(search).toHaveAttribute("aria-selected","true");
 await page.keyboard.press("ArrowDown");
 await expect(home).toBeFocused();
 await page.keyboard.press("ArrowUp");
 await expect(help).toBeFocused();
 await page.keyboard.press("Home");
 await expect(home).toBeFocused();
 await expect(search.getByText("S",{exact:true})).toHaveAttribute("aria-hidden","true");
 await expect(search).toHaveAccessibleName("Search");
 await expect(search).toHaveCSS("background-color","rgba(178, 167, 255, 0.15)");
 await page.keyboard.press("Tab");
 await expect(page.getByRole("button",{name:"After rail"})).toBeFocused();
 await page.keyboard.press("Shift+Tab");
 await expect(search).toBeFocused();
});

test("focus returns to the selected tab when a focused destination becomes disabled",async({page})=>{
 await page.goto("/native-navigation-rail");
 await item(page,"Home").focus();
 await page.keyboard.press("ArrowDown");
 await expect(item(page,"Search")).toBeFocused();
 await page.evaluate(()=>window.dispatchEvent(new Event("disable-native-rail-search")));
 await expect(item(page,"Search")).toBeDisabled();
 await expect(item(page,"Home")).toBeFocused();
 await page.keyboard.press("ArrowDown");
 await expect(item(page,"Activity")).toBeFocused();
 await expect(requests(page)).toHaveText("None");
});

test("missing or disabled selection starts at the first enabled destination; a disabled rail is skipped",async({page})=>{
 for(const selected of ["none","blocked"]){
  await page.goto(`/native-navigation-rail?selected=${selected}`);
  await expect(item(page,"Home")).toHaveAttribute("tabindex","0");
  await expect(item(page,"Blocked")).toBeDisabled();
 }
 await page.goto("/native-navigation-rail?enabled=false");
 await expect(rail(page).locator('[tabindex="0"]')).toHaveCount(0);
 await page.getByRole("button",{name:"Before rail"}).focus();
 await page.keyboard.press("Tab");
 await expect(page.getByRole("button",{name:"After rail"})).toBeFocused();
});

test("Enter checks modifiers on keydown, activates once, and preserves pointer and synthesized clicks",async({page})=>{
 await page.goto("/native-navigation-rail");
 const help=item(page,"Help");
 await help.focus();
 await page.keyboard.down("Control");
 await page.keyboard.down("Enter");
 await page.keyboard.up("Control");
 await page.keyboard.up("Enter");
 await expect(requests(page)).toHaveText("None");
 await expect(item(page,"Home")).toHaveAttribute("aria-selected","true");

 // Help is vetoed by the fixture, so a duplicate release would still call the app.
 await page.keyboard.down("Enter");
 await expect(requests(page)).toHaveText("help");
 await page.keyboard.down("Enter");
 await page.keyboard.up("Enter");
 await expect(requests(page)).toHaveText("help");
 await help.click();
 await expect(requests(page)).toHaveText("help, help");
 // DOM click, like an assistive-technology click, has no keyboard-origin release.
 await help.evaluate(node=>node.click());
 await expect(requests(page)).toHaveText("help, help, help");
});

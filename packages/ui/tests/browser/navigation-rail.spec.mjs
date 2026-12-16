import { test, expect } from "playwright/test";
import { createRequire } from "node:module";

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

const rail = page => page.getByRole("tablist",{name:"Workspace sections"});
const tab = (page,name) => rail(page).getByRole("tab",{name});

test("a vertical rail moves focus without navigating, skips disabled tabs and commits on activation", async ({page}) => {
  await page.goto("/navigation-rail?dir=rtl&edge=left");
  const alpha = tab(page,"Alpha"), settings = tab(page,"Settings"), help = tab(page,"Help");
  await expect(rail(page)).toHaveAttribute("aria-orientation","vertical");
  await expect(rail(page).locator('[tabindex="0"]')).toHaveCount(1);
  await page.getByRole("button",{name:"Switch edge"}).focus();
  await page.keyboard.press("Tab");
  await expect(alpha).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(settings).toBeFocused();
  await expect(settings).toHaveAttribute("tabindex","0");
  await expect(alpha).toHaveAttribute("aria-selected","true");
  await expect(page.getByTestId("rail-request")).toHaveText("No request");
  await page.keyboard.press("ArrowLeft");
  await expect(settings).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(settings).toHaveAttribute("aria-selected","true");
  await expect(page.getByTestId("rail-request")).toHaveText("settings");
  await page.keyboard.press("End");
  await expect(help).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByTestId("rail-request")).toHaveText("help");
  await expect(settings).toHaveAttribute("aria-selected","true");
  await page.keyboard.press("ArrowDown");
  await expect(alpha).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(help).toBeFocused();
  await page.keyboard.press("Home");
  await expect(alpha).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox",{name:"Draft"})).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(settings).toBeFocused();
});

test("the rail judges Enter modifiers at keydown and preserves pointer and synthesized clicks",async({page})=>{
  await page.goto("/navigation-rail");
  const help=tab(page,"Help");
  const requests=page.getByTestId("rail-request-count");
  await help.focus();
  await page.keyboard.down("Control");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Control");
  await page.keyboard.up("Enter");
  await expect(requests).toHaveText("0");
  await expect(tab(page,"Alpha")).toHaveAttribute("aria-selected","true");

  // The fixture vetoes Help, so a duplicate activation would call it again.
  await page.keyboard.down("Enter");
  await expect(requests).toHaveText("1");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(requests).toHaveText("1");
  await help.click();
  await expect(requests).toHaveText("2");
  await help.evaluate(node=>node.click());
  await expect(requests).toHaveText("3");
  await expect(tab(page,"Alpha")).toHaveAttribute("aria-selected","true");
});

test("missing or disabled selections fall back to the first enabled tab and no disabled rail tab receives Tab", async ({page}) => {
  await page.goto("/navigation-rail?selected=none");
  await expect(tab(page,"Alpha")).toHaveAttribute("tabindex","0");
  await expect(rail(page).getByRole("tab",{selected:true})).toHaveCount(0);
  await page.goto("/navigation-rail?selected=blocked");
  await expect(tab(page,"Alpha")).toHaveAttribute("tabindex","0");
  await expect(tab(page,"Blocked")).toBeDisabled();
  await page.goto("/navigation-rail?mode=disabled");
  await expect(rail(page).locator('[tabindex="0"]')).toHaveCount(0);
});

test("the enclosing rail still dispatches the app's blur handler", async ({page}) => {
  await page.goto("/navigation-rail");
  const alpha=tab(page,"Alpha");
  await alpha.focus();
  await expect(alpha).toBeFocused();
  await page.getByRole("textbox",{name:"Draft"}).focus();
  await expect(page.getByTestId("rail-blurs")).toHaveText("1");
});

for(const mutation of ["disable","remove"]){
  test(`a focused destination that changes (${mutation}) hands focus back to the enabled tab stop`, async ({page})=>{
    await page.goto("/navigation-rail?edge=left");
    await tab(page,"Alpha").focus();
    await page.keyboard.press("ArrowDown");
    await expect(tab(page,"Settings")).toBeFocused();
    await page.evaluate(detail=>window.dispatchEvent(new CustomEvent("mutate-rail",{detail})),mutation);
    await expect(tab(page,"Alpha")).toBeFocused();
    await expect(rail(page).locator('[tabindex="0"]')).toHaveCount(1);
    await expect(page.getByTestId("rail-request")).toHaveText("No request");
    await page.keyboard.press("ArrowDown");
    await expect(tab(page,"Help")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("textbox",{name:"Draft"})).toBeFocused();
  });
}

test("an emptied focus group clears stale focus and doesn't steal it from the app", async ({page})=>{
  await page.goto("/navigation-rail?edge=left");
  await tab(page,"Alpha").focus();
  await page.keyboard.press("ArrowDown");
  await expect(tab(page,"Settings")).toBeFocused();
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent("mutate-rail",{detail:"disable-all"})));
  await expect(rail(page).locator('[tabindex="0"]')).toHaveCount(0);
  await expect(tab(page,"Settings")).not.toBeFocused();
  const draft=page.getByRole("textbox",{name:"Draft"});
  await draft.focus();
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent("mutate-rail",{detail:"restore"})));
  await expect(draft).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(tab(page,"Alpha")).toBeFocused();
});

test("collapsed tabs without authored icons keep a visible initial and full accessible name", async ({page}) => {
  await page.goto("/navigation-rail");
  const settings = tab(page,"Settings");
  await expect(settings.getByText("S",{exact:true})).toBeVisible();
  await expect(settings.getByText("S",{exact:true})).toHaveAttribute("aria-hidden","true");
  await expect(tab(page,"Alpha").getByTestId("rail-decorative-icon").locator("..")).toHaveAttribute("aria-hidden","true");
  await expect(settings).toHaveAccessibleName("Settings");
  const rect = await settings.boundingBox();
  expect(rect?.height).toBeGreaterThanOrEqual(44);
  expect(rect?.width).toBeGreaterThanOrEqual(44);
});

test("edge and direction are independent, and flipping edge preserves the content instance", async ({page}) => {
  await page.goto("/navigation-rail?dir=rtl");
  const rect = () => rail(page).boundingBox();
  const content = page.getByTestId("rail-content");
  const draft = page.getByRole("textbox",{name:"Draft"});
  await expect(content).toHaveCSS("direction","rtl");
  await expect(rail(page)).toHaveCSS("direction","rtl");
  const first = await rect();
  const contentBefore = await content.boundingBox();
  expect((first?.x ?? 0)-(contentBefore?.x ?? 0)).toBeGreaterThan(100);
  await draft.fill("keep this draft");
  await page.getByRole("button",{name:"Toggle direction"}).click();
  await expect(content).toHaveCSS("direction","ltr");
  expect(await rect()).toEqual(first);
  await page.getByRole("button",{name:"Switch edge"}).click();
  expect((await rect())?.x).toBeLessThan((await content.boundingBox())?.x ?? 0);
  await expect(draft).toHaveValue("keep this draft");
  await page.getByRole("button",{name:"Toggle direction"}).click();
  await expect(content).toHaveCSS("direction","rtl");
  expect((await rect())?.x).toBeLessThan((await content.boundingBox())?.x ?? 0);
  await page.goto("/navigation-rail?dir=rtl&override=ltr");
  await expect(content).toHaveCSS("direction","ltr");
});

test("consumer style owns width and the shell controls the inside border", async ({page}) => {
  await page.goto("/navigation-rail?width=104&dir=rtl");
  await expect(rail(page)).toHaveCSS("width","104px");
  await expect(rail(page)).toHaveCSS("border-left-width","1px");
  await expect(rail(page)).toHaveCSS("border-right-width","0px");
  await page.getByRole("button",{name:"Switch edge"}).click();
  await expect(rail(page)).toHaveCSS("border-right-width","1px");
  await expect(rail(page)).toHaveCSS("border-left-width","0px");
  await page.goto("/navigation-rail?unstyled=true&width=88");
  await expect(rail(page)).toHaveCSS("width","88px");
  await expect(rail(page)).toHaveCSS("border-left-width","0px");
});

test("an app may leave tab selection to the rail", async ({page}) => {
  await page.goto("/navigation-rail?mode=uncontrolled");
  await expect(tab(page,"Alpha")).toHaveAttribute("aria-selected","true");
  await tab(page,"Help").click();
  await expect(tab(page,"Help")).toHaveAttribute("aria-selected","true");
  await expect(page.getByTestId("rail-request")).toHaveText("help");
});

function ratio(foreground, background) {
  const luminance = color => {
    const match = color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if (!match) throw new Error(`Expected opaque sRGB color, received ${color}`);
    const [r,g,b] = match.slice(1).map(value=>{
      const s = Number(value)/255;
      return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4;
    });
    return 0.2126*r+0.7152*g+0.0722*b;
  };
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
}
for (const theme of ["light","dark"]) {
  test(`rail text reaches 4.5:1 contrast in the ${theme} fixture theme`, async ({page})=>{
    await page.goto(`/navigation-rail?expanded=true&theme=${theme}&selected=settings`);
    const selected = tab(page,"Settings");
    const foreground = name => tab(page,name).getByText(name,{exact:true}).evaluate(node=>getComputedStyle(node).color);
    const background = locator => locator.evaluate(node=>getComputedStyle(node).backgroundColor);
    expect(ratio(await foreground("Settings"),await background(selected))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(await foreground("Help"),await background(rail(page)))).toBeGreaterThanOrEqual(4.5);
    await page.addScriptTag({path:axePath});
    const violations=await page.evaluate(async ()=>{
      const {violations}=await window.axe.run('[data-testid="fixture-rail"]',{
        runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]},
      });
      return violations.map(({id,description})=>({id,description}));
    });
    expect(violations).toEqual([]);
  });
}

test("the selected destination retains a visible outline in forced-colors mode", async ({page})=>{
  await page.emulateMedia({forcedColors:"active",reducedMotion:"reduce"});
  await page.goto("/navigation-rail?expanded=true&selected=settings");
  const selected = tab(page,"Settings");
  await expect(selected).toHaveCSS("border-top-width","2px");
  const color = await selected.evaluate(node=>getComputedStyle(node).borderTopColor);
  expect(color).not.toBe(await selected.evaluate(node=>getComputedStyle(node).backgroundColor));
  await expect(selected).toHaveCSS("transition-duration","0s");
});

test("composition keys leave focus and selection with the input method", async ({page}) => {
  await page.goto("/navigation-rail");
  const settings = tab(page,"Settings");
  await settings.focus();
  for (const key of ["Enter"," ","ArrowDown","Home"]) {
    const ignored = await settings.evaluate((node,key) =>
      node.dispatchEvent(new KeyboardEvent("keydown",{bubbles:true,cancelable:true,isComposing:true,key})),key);
    expect(ignored).toBe(true);
    await expect(settings).toBeFocused();
  }
  await expect(page.getByTestId("rail-request-count")).toHaveText("0");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("rail-request-count")).toHaveText("1");
});

test("collapsed initials preserve combining marks and joined emoji", async ({page}) => {
  for (const initial of ["E\u0301", "👩🏽‍💻"]) {
    const label=initial+"quipe";
    await page.goto("/navigation-rail?settingsLabel="+encodeURIComponent(label));
    const destination=tab(page,label);
    await expect(destination).toHaveText(initial);
    await expect(destination).toHaveAccessibleName(label);
  }
});

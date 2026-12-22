import {test,expect} from "playwright/test";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const require=createRequire(import.meta.url);
const axeSource=readFileSync(require.resolve("axe-core/axe.min.js"),"utf8");

const sheet=(page,name="Plan a route")=>page.getByRole("dialog",{name,exact:true});
const routePanel=page=>sheet(page).getByTestId("route-sheet-panel");

test("imperative presentation, snap, and dismissal preserve scroll content and return focus",async({page})=>{
  await page.setViewportSize({width:560,height:800});
  await page.goto("/sheet-control");
  const opener=page.getByRole("button",{name:"Plan a route",exact:true});
  await opener.click();
  await expect(sheet(page)).toBeVisible();
  await expect(routePanel(page)).toHaveCSS("height","400px");
  const input=sheet(page).getByRole("textbox",{name:"Starting point"});
  await input.fill("Brooklyn");
  await sheet(page).getByRole("button",{name:"Expand route"}).click();
  await expect(routePanel(page)).toHaveCSS("height","800px");
  await expect(input).toHaveValue("Brooklyn");
  await sheet(page).getByRole("button",{name:"Collapse route"}).click();
  await expect(routePanel(page)).toHaveCSS("height","400px");
  await expect(page.getByTestId("route-sheet")).toHaveCSS("border-top-width","2px");
  await sheet(page).getByRole("button",{name:"Dismiss route"}).click();
  await expect(sheet(page)).toBeHidden();
  await expect(opener).toBeFocused();
  await page.getByRole("button",{name:"Plan a full-screen route"}).click();
  await expect(routePanel(page)).toHaveCSS("height","800px");
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toBeHidden();
});

test("the app owns controlled visibility and explicit dismissal works when Escape does not",async({page})=>{
  await page.goto("/sheet-control");
  const opener=page.getByRole("button",{name:"Request controlled sheet"});
  await opener.click();
  await expect(page.getByTestId("sheet-request")).toHaveText("true");
  await expect(sheet(page,"Review changes")).toBeHidden();
  await page.getByRole("button",{name:"Accept controlled changes"}).click();
  await opener.click();
  const review=sheet(page,"Review changes");
  await expect(review).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(review).toBeVisible();
  await review.getByRole("button",{name:"Dismiss review"}).click();
  await expect(page.getByTestId("sheet-request")).toHaveText("false");
  await expect(review).toBeHidden();
});

test("keyboard height control, pointer drag, and a shortened visual viewport",async({page})=>{
  await page.setViewportSize({width:560,height:800});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/sheet-control");
  await page.getByRole("button",{name:"Plan a route",exact:true}).click();
  const panel=routePanel(page), grip=panel.getByRole("slider",{name:"Sheet height"});
  await grip.focus();
  await page.keyboard.press("ArrowUp");
  await expect(panel).toHaveCSS("height","800px");
  await page.keyboard.press("Home");
  await expect(panel).toHaveCSS("height","400px");
  const rect=await grip.boundingBox();
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down();
  await page.mouse.move(rect.x+rect.width/2,100,{steps:10});
  await page.mouse.up();
  await expect(panel).toHaveCSS("height","800px");
  const destination=panel.getByRole("textbox",{name:"Destination"});
  await destination.fill("Queens");
  await page.evaluate(()=>{
    Object.defineProperty(window.visualViewport,"height",{configurable:true,value:470});
    window.visualViewport.dispatchEvent(new Event("resize"));
  });
  await expect(panel).toHaveCSS("height","470px");
  const box=await panel.boundingBox();
  expect(box.y+box.height).toBeLessThanOrEqual(470);
  await expect(destination).toBeInViewport();
  await expect(destination).toHaveValue("Queens");
  const background=page.getByRole("button",{name:"Plan a route",exact:true});
  for(let i=0;i<10;i++){
    await page.keyboard.press("Tab");
    await expect(background).not.toBeFocused();
  }
});

test("a sub-target fixed height does not hide the only dismissal control",async({page})=>{
  await page.goto("/sheet-control");
  await page.getByRole("button",{name:"Open tiny sheet"}).click();
  const tiny=sheet(page,"Tiny stop");
  const close=tiny.getByRole("button",{name:"Close tiny stop"});
  await expect(close).toBeInViewport();
  const box=await close.boundingBox();
  const panel=await tiny.getByTestId("tiny-stop-panel").boundingBox();
  expect(box.y+box.height).toBeLessThanOrEqual(panel.y+panel.height);
  await close.click();
  await expect(tiny).toBeHidden();
});

test("a sheet opened inside a modal closes before the parent and restores the nested trigger",async({page})=>{
  await page.goto("/sheet-control");
  await page.getByRole("button",{name:"Open route editor"}).click();
  const parent=sheet(page,"Route editor");
  await expect(parent).toBeVisible();
  const trigger=parent.getByRole("button",{name:"Open nested sheet"});
  await trigger.click();
  await expect(sheet(page,"Add a stop")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet(page,"Add a stop")).toBeHidden();
  await expect(parent).toBeVisible();
  await expect(trigger).toBeFocused();
});

for(const appearance of ["light","dark","forced"])test(`sheet heading and controls retain contrast in ${appearance}`,async({page},info)=>{
  if(appearance==="forced")await page.emulateMedia({forcedColors:"active"});
  await page.goto("/sheet-control");
  if(appearance==="dark")await page.evaluate(()=>document.documentElement.dataset.theme="dark");
  await page.getByRole("button",{name:"Plan a route",exact:true}).click();
  const rendered=sheet(page),panel=routePanel(page);
  const close=rendered.getByRole("button",{name:"Close route planner"});
  const rect=await close.boundingBox();
  expect(rect.width).toBeGreaterThanOrEqual(44);
  expect(rect.height).toBeGreaterThanOrEqual(44);
  const ratio=await panel.evaluate(root=>{
    const channel=value=>value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4;
    const luminance=css=>{
      const [r,g,b]=css.match(/[\d.]+/g).slice(0,3).map(n=>channel(Number(n)/255));
      return 0.2126*r+0.7152*g+0.0722*b;
    };
    const fg=luminance(getComputedStyle(root.querySelector('h1,h2,h3,h4,h5,h6,[role="heading"]')).color);
    const bg=luminance(getComputedStyle(root).backgroundColor);
    return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
  await page.addScriptTag({content:axeSource});
  const violations=await rendered.evaluate(async el=>(await window.axe.run(el,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
  expect(violations).toEqual([]);
  await info.attach("sheet-contrast-"+appearance,{contentType:"application/json",body:JSON.stringify({ratio,violations})});
});

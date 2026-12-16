import {test,expect} from "playwright/test";
import {mkdirSync} from "node:fs";
const shots=process.env.SPATIAL_SHOTS??"shots";
mkdirSync(shots,{recursive:true});
const status=page=>page.getByTestId("entry-status");

test("no headset: the inline screen stays usable and no enter button is offered",async({page})=>{
  await page.goto("/");
  await expect(status(page)).toHaveText("No headset found. Everything on this screen still works.");
  await expect(page.getByRole("button",{name:"View in VR"})).toHaveCount(0);
  await expect(status(page)).toHaveAttribute("aria-live","polite");
  const save=page.getByRole("button",{name:"Save to board"});
  await save.click();
  await save.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("saved")).toHaveText("Saved 2 times");
  const box=await save.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({path:shots+"/inline-no-headset.png",fullPage:true});
});

test("emulated Quest 3: enter, pause, resume and exit while the inline screen keeps its state",async({page})=>{
  await page.goto("/?xr=iwer");
  const enter=page.getByRole("button",{name:"View in VR"});
  await expect(enter).toBeVisible();
  await page.getByRole("button",{name:"Save to board"}).click();
  await page.screenshot({path:shots+"/iwer-before-enter.png",fullPage:true});
  await enter.click();
  await expect(status(page)).toHaveText("Session running");
  await expect.poll(()=>page.evaluate(()=>window.__frames)).toBeGreaterThan(5);
  expect(await page.evaluate(()=>window.__lastPose)).not.toBeNull();
  await page.screenshot({path:shots+"/iwer-session-running.png",fullPage:true});

  await page.evaluate(()=>window.__xrDevice.updateVisibilityState("hidden"));
  await expect(status(page)).toHaveText("Session paused");
  await page.evaluate(()=>window.__xrDevice.updateVisibilityState("visible"));
  await expect(status(page)).toHaveText("Session running");

  const exit=page.getByRole("button",{name:"Exit VR"});
  await exit.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button",{name:"View in VR"})).toBeVisible();
  await expect(status(page)).toHaveText("");
  expect(await page.evaluate(()=>window.__xrDevice.activeSession)).toBeUndefined();
  const frames=await page.evaluate(()=>window.__frames);
  await page.waitForTimeout(300);
  expect(await page.evaluate(()=>window.__frames)).toBe(frames);
  await expect(page.getByTestId("saved")).toHaveText("Saved 1 times");
  expect(await page.evaluate(()=>window.__events)).toEqual(["active","paused:hidden","active","inline"]);
});

test("emulated Quest 3: a session ended outside the page returns to the inline screen with a notice",async({page})=>{
  await page.goto("/?xr=iwer");
  await page.getByRole("button",{name:"View in VR"}).click();
  await expect(status(page)).toHaveText("Session running");
  // The headset or browser ends the session (system menu, headset removed).
  await page.evaluate(()=>window.__xrDevice.activeSession.end());
  await expect(status(page)).toHaveText("The session ended. You are back on this screen.");
  await expect(page.getByRole("button",{name:"View in VR"})).toBeVisible();
  await page.getByRole("button",{name:"Save to board"}).click();
  await expect(page.getByTestId("saved")).toHaveText("Saved 1 times");
  await page.screenshot({path:shots+"/iwer-ended-by-system.png",fullPage:true});
  await page.goto("/?xr=iwer&theme=dark");
  await expect(page.getByRole("button",{name:"View in VR"})).toBeVisible();
  await page.screenshot({path:shots+"/iwer-dark.png",fullPage:true});
});

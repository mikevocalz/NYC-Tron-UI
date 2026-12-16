import {expect,test} from "playwright/test";

test("titleless dialog stays named, traps keyboard focus and closes through its explicit action",async({page})=>{
  await page.goto("/dialog-titleless");
  const opener=page.getByRole("button",{name:"Open titleless"});
  await opener.click();
  const dialog=page.getByRole("dialog",{name:"Document settings"});
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription("Update the document's metadata.");
  await expect(dialog.getByRole("heading")).toHaveCount(0);
  const close=dialog.getByRole("button",{name:"Close settings"});
  await expect(close).toBeFocused();
  expect((await close.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await close.boundingBox()).width).toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button",{name:"Reset settings"})).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.getByTestId("dismiss-reason")).toHaveText("action");
});

test("caller label names a headed dialog and busy dialogs block the close action",async({page})=>{
  await page.goto("/dialog-titleless");
  await page.getByRole("button",{name:"Open labeled heading"}).click();
  const dialog=page.getByRole("dialog",{name:"Document settings"});
  await expect(dialog.getByRole("heading",{name:"Visible title"})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId("dismiss-reason")).toHaveText("escape");
  await page.getByRole("button",{name:"Open busy"}).click();
  const close=dialog.getByRole("button",{name:"Close settings"});
  await expect(close).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
});

test("a browser confirmation above an open modal returns to it after Cancel",async({page})=>{
  await page.goto("/dialog-titleless");
  await page.getByRole("button",{name:"Open modal route"}).click();
  const opener=page.getByRole("button",{name:"Request delete"});
  await opener.click();
  const alert=page.getByRole("alertdialog",{name:"Delete this draft?"});
  const cancel=alert.getByRole("button",{name:"Cancel"});
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(alert).toHaveCount(0);
  await expect(page.getByText("Document route")).toBeVisible();
  await expect(page.getByTestId("cancel-count")).toHaveText("1");
  await expect(opener).toBeFocused();
});

function luminance(rgb){
  const channels=rgb.match(/\d+(?:\.\d+)?/g).slice(0,3).map(value=>Number(value)/255);
  const linear=channels.map(value=>value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4);
  return 0.2126*linear[0]+0.7152*linear[1]+0.0722*linear[2];
}

for(const theme of ["light","dark"]){
  test(`dialog text contrast is at least 4.5:1 in ${theme} mode`,async({page})=>{
    await page.goto(`/dialog-titleless?theme=${theme}`);
    await page.getByRole("button",{name:"Open labeled heading"}).click();
    const dialog=page.getByRole("dialog",{name:"Document settings"});
    for(const text of [dialog.getByRole("heading"),dialog.getByText("Update the document's metadata.",{exact:true})]){
      const colors=await text.evaluate(node=>({
        foreground:getComputedStyle(node).color,
        background:getComputedStyle(node.closest('[role="dialog"]')).backgroundColor,
      }));
      const values=[luminance(colors.foreground),luminance(colors.background)];
      expect((Math.max(...values)+0.05)/(Math.min(...values)+0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("a legacy title may be blank while closed and populated when opening",async({page})=>{
  await page.goto("/dialog-titleless");
  const opener=page.getByRole("button",{name:"Load and open legacy title"});
  await opener.click();
  const dialog=page.getByRole("dialog",{name:"Loaded settings"});
  await expect(dialog.getByRole("heading",{name:"Loaded settings"})).toBeVisible();
  await dialog.getByRole("button",{name:"Close",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("a nested dialog owns Tab and only the active modal consumes one Escape press",async({page})=>{
  await page.goto("/dialog-titleless");
  const parentOpener=page.getByRole("button",{name:"Open parent panel"});
  await parentOpener.click();
  const parent=page.getByRole("dialog",{name:"Parent panel"});
  const childOpener=parent.getByRole("button",{name:"Open child panel"});
  await childOpener.click();
  const child=page.getByRole("dialog",{name:"Child panel"});
  const closeChild=child.getByRole("button",{name:"Close child"});
  await expect(closeChild).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(child.getByRole("button",{name:"Child action"})).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(closeChild).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(child.getByRole("button",{name:"Child action"})).toBeFocused();

  await page.keyboard.down("Escape");
  await expect(child).toBeVisible();
  await expect(parent).toBeVisible();
  await page.keyboard.up("Escape");
  await expect(child).toHaveCount(0);
  await expect(parent).toBeVisible();
  await expect(childOpener).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(parent).toHaveCount(0);
  await expect(parentOpener).toBeFocused();
});

test("Tab bypasses hidden, inert, disabled and programmatic-only controls as panels change",async({page})=>{
  await page.goto("/dialog-titleless");
  await page.getByRole("button",{name:"Open titleless"}).click();
  const panel=page.getByRole("dialog",{name:"Document settings"});
  const close=panel.getByRole("button",{name:"Close settings"});
  const reset=panel.getByRole("button",{name:"Reset settings"});
  await expect(close).toBeFocused();
  // Model arbitrary app-provided descendants, including native HTML controls.
  await panel.evaluate(root=>{
    const group=document.createElement("div");
    group.innerHTML=`<button tabindex="-1">Programmatic</button>
      <fieldset disabled><button>Disabled field</button></fieldset>
      <button disabled tabindex="0">Waiting</button>
      <div aria-hidden="true"><button>Decorative</button></div>
      <div inert><button>Inactive</button></div>
      <button style="visibility:hidden">Invisible</button>
      <button style="display:none">Collapsed</button>
      <button hidden data-extra>Expanded</button>`;
    root.append(group);
  });
  await page.keyboard.press("Shift+Tab");
  await expect(reset).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await panel.locator("[data-extra]").evaluate(el=>{el.hidden=false;});
  await page.keyboard.press("Shift+Tab");
  await expect(panel.getByRole("button",{name:"Expanded"})).toBeFocused();
});

test("one Escape dismisses a nested popover without closing the underlying dialog",async({page})=>{
  await page.goto("/dialog-titleless");
  await page.getByRole("button",{name:"Open document",exact:true}).click();
  const trigger=page.getByRole("button",{name:"Open options"});
  await trigger.click();
  const popover=page.getByRole("dialog",{name:"Document options"});
  const copy=popover.getByRole("button",{name:"Copy link"});
  await copy.focus();
  await page.keyboard.press("Tab");
  await expect(popover.getByRole("button",{name:"Share document"})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveCount(0);
});

for(const interceptions of [1,2]){
  test(`danger confirmations recover when Cancel focus is intercepted ${interceptions===1?"once":"twice"}`,async({page})=>{
    await page.goto("/dialog-titleless");
    await page.getByRole("button",{name:"Open modal route"}).click();
    const opener=page.getByRole("button",{name:"Request delete"});
    await opener.evaluate((trigger,count)=>{
      const focus=HTMLElement.prototype.focus;
      let attempts=0;
      HTMLElement.prototype.focus=function(options){
        if(this.getAttribute("aria-label")==="Cancel"){
          if(++attempts===count)HTMLElement.prototype.focus=focus;
          trigger.setAttribute("data-intercepted",String(attempts));
          return focus.call(trigger,options);
        }
        return focus.call(this,options);
      };
    },interceptions);
    await opener.click();
    await expect(opener).toHaveAttribute("data-intercepted",String(interceptions));
    await expect(page.getByRole("alertdialog").getByRole("button",{name:"Cancel"})).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(opener).toBeFocused();
    await expect(page.getByTestId("cancel-count")).toHaveText("1");
  });
}

test("an intercepted confirmation yields to Shift+Tab before the next focus request",async({page})=>{
  await page.goto("/dialog-titleless");
  await page.getByRole("button",{name:"Open modal route"}).click();
  const opener=page.getByRole("button",{name:"Request delete"});
  await opener.evaluate(trigger=>{
    const focus=HTMLElement.prototype.focus;
    HTMLElement.prototype.focus=function(options){
      if(this.getAttribute("aria-label")==="Cancel"){
        HTMLElement.prototype.focus=focus;
        focus.call(trigger,options);
        // Hold just the recovery callback. The outgoing trap may still own
        // focus on the next frame, so send a real key only after handoff.
        const schedule=window.requestAnimationFrame;
        queueMicrotask(()=>{window.requestAnimationFrame=schedule;});
        window.requestAnimationFrame=callback=>{
          window.requestAnimationFrame=schedule;
          trigger.resumeRecovery=()=>new Promise(resolve=>{
            requestAnimationFrame(time=>{callback(time);resolve();});
          });
          trigger.setAttribute("data-recovery","pending");
          return -1;
        };
        return;
      }
      return focus.call(this,options);
    };
  });
  await opener.click();
  await expect(opener).toHaveAttribute("data-recovery","pending");
  const panel=page.getByRole("alertdialog");
  const confirm=panel.getByRole("button",{name:"Delete draft"});
  await expect.poll(()=>panel.evaluate(node=>{
    node.focus();
    return node.ownerDocument.activeElement===node;
  })).toBe(true);
  await page.keyboard.press("Shift+Tab");
  await expect(confirm).toBeFocused();
  await opener.evaluate(trigger=>trigger.resumeRecovery());
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("Cancel takes focus after the outgoing modal releases its capture listeners",async({page})=>{
  await page.goto("/dialog-titleless");
  await page.getByRole("button",{name:"Open modal route"}).click();
  const opener=page.getByRole("button",{name:"Request delete"});
  await opener.evaluate(trigger=>{
    const remove=document.removeEventListener;
    const pending=[];
    // Keep the real RN Web focus trap through four paint opportunities.
    // Do not direct focus or send a key while the listeners overlap.
    document.removeEventListener=function(type,listener,capture){
      if(type!=="focus"||capture!==true)return remove.call(this,type,listener,capture);
      pending.push(listener);
      if(pending.length!==1)return;
      let frames=4;
      const release=()=>{
        if(--frames>0)return requestAnimationFrame(release);
        document.removeEventListener=remove;
        for(const held of pending)remove.call(document,"focus",held,true);
        trigger.setAttribute("data-trap","released");
      };
      requestAnimationFrame(release);
    };
  });
  await opener.click();
  await expect(opener).toHaveAttribute("data-trap","released");
  await expect(page.getByRole("alertdialog").getByRole("button",{name:"Cancel"})).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("cancel-count")).toHaveText("1");
  await expect(opener).toBeFocused();
});

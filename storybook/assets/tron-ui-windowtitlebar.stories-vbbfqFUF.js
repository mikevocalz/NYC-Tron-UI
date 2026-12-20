import{r as o}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const p={id:"tron-ui-windowtitlebar",title:"UI/WindowTitleBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>o("@nyc-tron/ui","WindowTitleBar",t),parameters:{docs:{description:{component:"WindowTitleBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { createPageWindowHost } from "@nyc-tron/core/window-chrome";
import { WindowTitleBar, useWindowChrome } from "@nyc-tron/ui/components/window/WindowTitleBar";

// In-page geometry only; this does not resize the app's system window.
export default function Example() {
  const host = React.useRef<ReturnType<typeof createPageWindowHost> | null>(null);
  if (!host.current) {
    host.current = createPageWindowHost();
    host.current.open({id:"example",displayId:"page",rect:{x:0,y:0,width:640,height:480}});
  }
  const chrome = useWindowChrome(host.current,"example");
  return <WindowTitleBar chrome={chrome} title="Example document" controls={{kind:"drawn",layout:"windows"}} />;
}
`,language:"tsx"}}}},e={},d=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,d as __namedExportsOrder,p as default};

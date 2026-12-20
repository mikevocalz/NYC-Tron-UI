import{r as n}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const u={id:"tron-ui-otpinput",title:"UI/OTPInput",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/ui","OTPInput",t),parameters:{docs:{description:{component:"OTPInput is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { OTPInput } from "@nyc-tron/ui/components/forms/OTPInput";

export default function Example() {
  const store = useMemo(() => createStore<string>(() => ""), []);
  const value = useStore(store);
  const setValue = (next: string) => store.setState(next, true);

  return (
    <OTPInput id="code" label="Sample code" placeholder="123456"
      value={value} onValueChange={setValue} />
  );
}`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,u as default};

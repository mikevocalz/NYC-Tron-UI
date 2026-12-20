import{r as t}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const u={id:"tron-ui-radiogroupitem",title:"UI/RadioGroupItem",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>t("@nyc-tron/ui","RadioGroupItem",o),parameters:{docs:{description:{component:"RadioGroupItem is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { RadioGroup, RadioGroupItem } from "@nyc-tron/ui/components/forms/Radio";

export default function Example() {
  const store = useMemo(() => createStore<string>(() => "day"), []);
  const value = useStore(store);
  const setValue = (next: string) => store.setState(next, true);

  return (
    <RadioGroup label="Delivery" value={value} onValueChange={setValue}>
      <RadioGroupItem value="day" label="Daytime" />
      <RadioGroupItem value="evening" label="Evening" />
    </RadioGroup>
  );
}`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,u as default};

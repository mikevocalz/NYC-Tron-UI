import{r as n}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const l={id:"tron-ui-segmentedcontrol",title:"UI/SegmentedControl",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/ui","SegmentedControl",t),parameters:{docs:{description:{component:"SegmentedControl is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { SegmentedControl } from "@nyc-tron/ui/components/SegmentedControl";

export default function Example() {
  const store = useMemo(() => createStore<string>(() => "Week"), []);
  const value = useStore(store);
  const setValue = (next: string) => store.setState(next, true);

  return (
    <SegmentedControl
      aria-label="Time range"
      options={["Day", "Week", "Month"].map(label => ({ label, value: label }))}
      value={value}
      onChange={setValue}
    />
  );
}`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,l as default};

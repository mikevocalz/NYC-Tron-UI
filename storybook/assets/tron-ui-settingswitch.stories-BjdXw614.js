import{r as n}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const p={id:"tron-ui-settingswitch",title:"UI/SettingSwitch",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>n("@nyc-tron/ui","SettingSwitch",e),parameters:{docs:{description:{component:"SettingSwitch is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { SettingSwitch } from "@nyc-tron/ui/components/forms/SettingSwitch";

export default function Example() {
  const store = useMemo(() => createStore<boolean>(() => true), []);
  const value = useStore(store);
  const setValue = (next: boolean) => store.setState(next, true);

  return (
    <SettingSwitch label="Push notifications" styled disabled={false}
      on={value} onChange={setValue} />
  );
}`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,p as default};

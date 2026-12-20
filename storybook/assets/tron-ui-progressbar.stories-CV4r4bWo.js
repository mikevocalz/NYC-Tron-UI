import{r as t}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const p={id:"tron-ui-progressbar",title:"UI/ProgressBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>t("@nyc-tron/ui","ProgressBar",r),parameters:{docs:{description:{component:"ProgressBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import { ProgressBar } from "@nyc-tron/ui/components/feedback/ProgressBar";

export default function Example() {
  const store = useMemo(() => createStore<number>(() => 60), []);
  const value = useStore(store);
  const setValue = (next: number) => store.setState(next, true);

  return (
    <>
      <ProgressBar label="Upload" value={value} showValue />
      <Button title={value === 100 ? "Reset" : "Advance"}
        onPress={() => setValue(value === 100 ? 0 : value + 20)} />
    </>
  );
}`,language:"tsx"}}}},e={},i=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,i as __namedExportsOrder,p as default};

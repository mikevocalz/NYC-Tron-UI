import{r}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const p={id:"tron-ui-tabbar",title:"UI/TabBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>r("@nyc-tron/ui","TabBar",t),parameters:{docs:{description:{component:"TabBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { TabBar } from "@nyc-tron/ui/components/TabBar";

export default function Example() {
  const store = useMemo(() => createStore<string>(() => "Inbox"), []);
  const value = useStore(store);
  const setValue = (next: string) => store.setState(next, true);

  return (
    <TabBar aria-label="Mail" density="compact"
      tabs={["Inbox", "Sent", "Drafts"].map(key => ({
        key, label: key, active: key === value,
        onPress: () => setValue(key),
      }))}
    />
  );
}`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,p as default};

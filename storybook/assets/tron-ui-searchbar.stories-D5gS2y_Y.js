import{r as t}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const p={id:"tron-ui-searchbar",title:"UI/SearchBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>t("@nyc-tron/ui","SearchBar",r),parameters:{docs:{description:{component:"SearchBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { SearchBar } from "@nyc-tron/ui/components/forms/SearchBar";

export default function Example() {
  const store = useMemo(() => createStore<string>(() => ""), []);
  const value = useStore(store);
  const setValue = (next: string) => store.setState(next, true);

  return (
    <SearchBar label="Search stations" placeholder="Grand Central"
      value={value} onChangeText={setValue} />
  );
}`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,p as default};

import{r as t}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const p={id:"tron-ui-yeargrid",title:"UI/YearGrid",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>t("@nyc-tron/ui","YearGrid",r),parameters:{docs:{description:{component:"YearGrid is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { YearGrid } from "@nyc-tron/ui/components/forms/YearGrid";

export default function Example() {
  const store = useMemo(() => createStore<number>(() => 2026), []);
  const value = useStore(store);
  const setValue = (next: number) => store.setState(next, true);

  return (
    <YearGrid groupLabel="Year" minYear={2020} maxYear={2029}
      step="year" value={value} onChange={setValue} />
  );
}`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,p as default};

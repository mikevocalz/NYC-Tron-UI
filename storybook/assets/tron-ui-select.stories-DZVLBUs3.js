import{r as n}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const l={id:"tron-ui-select",title:"UI/Select",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/ui","Select",t),parameters:{docs:{description:{component:"Select is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { Select } from "@nyc-tron/ui/components/Select";

export default function Example() {
  const store = useMemo(() => createStore<string>(() => "Brooklyn"), []);
  const value = useStore(store);
  const setValue = (next: string) => store.setState(next, true);

  return (
    <Select
      label="Borough"
      options={["Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"]
        .map(value => ({ value }))}
      value={value}
      onValueChange={setValue}
    />
  );
}`,language:"tsx"}}}},e={},p=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,p as __namedExportsOrder,l as default};

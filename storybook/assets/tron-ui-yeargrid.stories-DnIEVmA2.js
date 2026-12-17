import{r as n}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const m={id:"tron-ui-yeargrid",title:"UI/YearGrid",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>n("@nyc-tron/ui","YearGrid",r),parameters:{docs:{description:{component:"YearGrid is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { YearGrid } from "@nyc-tron/ui/components/forms/YearGrid";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: number, next: number) => next,
    2026
  );

  return (
    <YearGrid groupLabel="Year" minYear={2020} maxYear={2029}
      step="year" value={value} onChange={setValue} />
  );
}`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,m as default};

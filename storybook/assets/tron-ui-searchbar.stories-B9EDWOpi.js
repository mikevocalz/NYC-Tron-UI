import{r as a}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const p={id:"tron-ui-searchbar",title:"UI/SearchBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>a("@nyc-tron/ui","SearchBar",r),parameters:{docs:{description:{component:"SearchBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { SearchBar } from "@nyc-tron/ui/components/forms/SearchBar";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: string, next: string) => next,
    ""
  );

  return (
    <SearchBar label="Search stations" placeholder="Grand Central"
      value={value} onChangeText={setValue} />
  );
}`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,p as default};

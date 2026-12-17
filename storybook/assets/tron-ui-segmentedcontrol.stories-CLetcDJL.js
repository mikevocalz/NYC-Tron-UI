import{r as t}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const l={id:"tron-ui-segmentedcontrol",title:"UI/SegmentedControl",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>t("@nyc-tron/ui","SegmentedControl",n),parameters:{docs:{description:{component:"SegmentedControl is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { SegmentedControl } from "@nyc-tron/ui/components/SegmentedControl";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: string, next: string) => next,
    "Week"
  );

  return (
    <SegmentedControl
      aria-label="Time range"
      options={["Day", "Week", "Month"].map(label => ({ label, value: label }))}
      value={value}
      onChange={setValue}
    />
  );
}`,language:"tsx"}}}},e={},p=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,p as __namedExportsOrder,l as default};

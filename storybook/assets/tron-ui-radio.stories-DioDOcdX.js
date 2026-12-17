import{r as o}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const d={id:"tron-ui-radio",title:"UI/Radio",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","Radio",n),parameters:{docs:{description:{component:"Radio is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { RadioGroup, Radio } from "@nyc-tron/ui/components/forms/Radio";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: string, next: string) => next,
    "day"
  );

  return (
    <RadioGroup label="Delivery" value={value} onValueChange={setValue}>
      <Radio value="day" label="Daytime" />
      <Radio value="evening" label="Evening" />
    </RadioGroup>
  );
}`,language:"tsx"}}}},e={},u=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,u as __namedExportsOrder,d as default};

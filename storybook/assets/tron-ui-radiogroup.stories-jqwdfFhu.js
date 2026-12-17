import{r}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const u={id:"tron-ui-radiogroup",title:"UI/RadioGroup",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>r("@nyc-tron/ui","RadioGroup",o),parameters:{docs:{description:{component:"RadioGroup is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { RadioGroup, RadioGroupItem } from "@nyc-tron/ui/components/forms/Radio";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: string, next: string) => next,
    "day"
  );

  return (
    <RadioGroup label="Delivery" value={value} onValueChange={setValue}>
      <RadioGroupItem value="day" label="Daytime" />
      <RadioGroupItem value="evening" label="Evening" />
    </RadioGroup>
  );
}`,language:"tsx"}}}},e={},d=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,d as __namedExportsOrder,u as default};

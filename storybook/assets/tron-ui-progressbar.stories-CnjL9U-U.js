import{r as n}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const c={id:"tron-ui-progressbar",title:"UI/ProgressBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>n("@nyc-tron/ui","ProgressBar",r),parameters:{docs:{description:{component:"ProgressBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { Button } from "@nyc-tron/ui/components/Button";
import { ProgressBar } from "@nyc-tron/ui/components/feedback/ProgressBar";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: number, next: number) => next,
    60
  );

  return (
    <>
      <ProgressBar label="Upload" value={value} showValue />
      <Button title={value === 100 ? "Reset" : "Advance"}
        onPress={() => setValue(value === 100 ? 0 : value + 20)} />
    </>
  );
}`,language:"tsx"}}}},e={},i=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,i as __namedExportsOrder,c as default};

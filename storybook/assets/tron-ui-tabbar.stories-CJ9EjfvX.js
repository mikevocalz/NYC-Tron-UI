import{r as a}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const p={id:"tron-ui-tabbar",title:"UI/TabBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>a("@nyc-tron/ui","TabBar",r),parameters:{docs:{description:{component:"TabBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { TabBar } from "@nyc-tron/ui/components/TabBar";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: string, next: string) => next,
    "Inbox"
  );

  return (
    <TabBar aria-label="Mail" density="compact"
      tabs={["Inbox", "Sent", "Drafts"].map(key => ({
        key, label: key, active: key === value,
        onPress: () => setValue(key),
      }))}
    />
  );
}`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,p as default};

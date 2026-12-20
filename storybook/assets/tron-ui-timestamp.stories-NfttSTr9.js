import{r as o}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const i={id:"tron-ui-timestamp",title:"UI/Timestamp",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>o("@nyc-tron/ui","Timestamp",e),parameters:{docs:{description:{component:"Timestamp is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { Timestamp as Component } from "@nyc-tron/ui/components/content/Timestamp";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "at": 1,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},c=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,c as __namedExportsOrder,i as default};

import{r as n}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const m={id:"tron-ui-documenttabbar",title:"UI/DocumentTabBar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>n("@nyc-tron/ui","DocumentTabBar",e),parameters:{docs:{description:{component:"DocumentTabBar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { DocumentTabBar as Component } from "@nyc-tron/ui/components/shell/DocumentTabBar";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "activeId": "example",
    "documents": [],
    "onActivate": () => {},
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},i=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,i as __namedExportsOrder,m as default};

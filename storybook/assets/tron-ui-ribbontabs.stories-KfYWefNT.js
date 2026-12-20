import{r as e}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-ui-ribbontabs",title:"UI/RibbonTabs",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>e("@nyc-tron/ui","RibbonTabs",o),parameters:{docs:{description:{component:"RibbonTabs is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { RibbonTabs as Component } from "@nyc-tron/ui/components/shell/RibbonTabs";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "activeTabId": "example",
    "onCommand": () => {},
    "onTabChange": () => {},
    "tabs": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},n={},m=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,m as __namedExportsOrder,c as default};

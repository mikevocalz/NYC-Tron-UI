import{r as o}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-macos-appkit-splitview",title:"macos-appkit/SplitView",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>o("@nyc-tron/macos-appkit","SplitView",e),parameters:{docs:{description:{component:"SplitView is a general component exported by @nyc-tron/macos-appkit. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { SplitView as Component } from "@nyc-tron/macos-appkit/split-view";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "content": <Text>Example content</Text>,
    "sidebar": <Text>Example content</Text>,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};

import{r as o}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const m={id:"tron-ui-avatar",title:"UI/Avatar",args:{inset:24,name:"Alex Chen",size:"lg"},argTypes:{size:{control:"radio",options:["sm","md","lg","xl"]},inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>o("@nyc-tron/ui","Avatar",e),parameters:{docs:{description:{component:"Avatar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { Avatar as Component } from "@nyc-tron/ui/components/content/Avatar";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "name": "Example",
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},c=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,c as __namedExportsOrder,m as default};

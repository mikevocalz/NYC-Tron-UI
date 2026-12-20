import{r as o}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const d={id:"tron-reserved-regions-reservedregionsoverride",title:"reserved-regions/ReservedRegionsOverride",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>o("@nyc-tron/reserved-regions","ReservedRegionsOverride",r),parameters:{docs:{description:{component:"ReservedRegionsOverride is a general component exported by @nyc-tron/reserved-regions. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { ReservedRegionsOverride as Component } from "@nyc-tron/reserved-regions/ReservedRegionsOverride";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "regions": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,d as default};

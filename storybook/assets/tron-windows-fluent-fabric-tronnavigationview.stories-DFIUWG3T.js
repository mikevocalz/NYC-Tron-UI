import{r as o}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const c={id:"tron-windows-fluent-fabric-tronnavigationview",title:"windows-fluent-fabric/TronNavigationView",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>o("@nyc-tron/windows-fluent-fabric","TronNavigationView",e),parameters:{docs:{description:{component:"TronNavigationView is a general component exported by @nyc-tron/windows-fluent-fabric. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { TronNavigationView as Component } from "@nyc-tron/windows-fluent-fabric";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "items": [],
    "onPaneOpenRequested": () => {},
    "onSelectionRequested": () => {},
    "paneOpen": false,
    "selectedId": null,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},n={},m=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,m as __namedExportsOrder,c as default};

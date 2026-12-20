import{r}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const c={id:"tron-ui-draggrabhandle",title:"UI/DragGrabHandle",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>r("@nyc-tron/ui","DragGrabHandle",e),parameters:{docs:{description:{component:"DragGrabHandle is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { DragGrabHandle as Component } from "@nyc-tron/ui/components/DragGrabHandle";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "label": "Example",
    "onCancel": () => {},
    "onCommit": () => {},
    "onMove": () => {},
    "onStart": () => {},
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},n={},m=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,m as __namedExportsOrder,c as default};

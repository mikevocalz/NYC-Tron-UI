import{r as e}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const c={id:"tron-ui-toastandprogress",title:"UI/ToastAndProgress",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>e("@nyc-tron/ui","ToastAndProgress",t),parameters:{docs:{description:{component:"ToastAndProgress is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { ToastAndProgress as Component } from "@nyc-tron/ui/components/shell/ToastAndProgress";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "jobs": [],
    "onDismissToast": () => {},
    "scope": "sample",
    "toasts": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},o={},m=["Default"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};export{o as Default,m as __namedExportsOrder,c as default};

import{r as e}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const c={id:"tron-native-controls-nativepointerinput",title:"native-controls/NativePointerInput",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>e("@nyc-tron/native-controls","NativePointerInput",n),parameters:{docs:{description:{component:"NativePointerInput is a general component exported by @nyc-tron/native-controls. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { NativePointerInput as Component } from "@nyc-tron/native-controls/NativePointerInput";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "height": 160,
    "label": "Example",
    "onBatch": () => {},
    "width": 240,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};

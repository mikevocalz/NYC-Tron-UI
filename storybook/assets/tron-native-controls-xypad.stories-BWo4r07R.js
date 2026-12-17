import{r as n}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const i={id:"tron-native-controls-xypad",title:"native-controls/XYPad",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/native-controls","XYPad",t),parameters:{docs:{description:{component:"XYPad is a general component exported by @nyc-tron/native-controls. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { XYPad as Component } from "@nyc-tron/native-controls/XYPad";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "label": "Example",
    "onCommit": () => {},
    "x": 1,
    "y": 1,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},o={},m=["Default"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};export{o as Default,m as __namedExportsOrder,i as default};

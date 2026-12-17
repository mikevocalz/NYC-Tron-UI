import{r as t}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const i={id:"tron-native-controls-arcknob",title:"native-controls/ArcKnob",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>t("@nyc-tron/native-controls","ArcKnob",o),parameters:{docs:{description:{component:"ArcKnob is a general component exported by @nyc-tron/native-controls. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { ArcKnob as Component } from "@nyc-tron/native-controls/ArcKnob";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "label": "Example",
    "maximum": 100,
    "minimum": 0,
    "onCommit": () => {},
    "step": 1,
    "value": 1,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},n={},m=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,m as __namedExportsOrder,i as default};

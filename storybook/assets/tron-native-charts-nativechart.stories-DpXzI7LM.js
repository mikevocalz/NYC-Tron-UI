import{r as a}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const c={id:"tron-native-charts-nativechart",title:"native-charts/NativeChart",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>a("@nyc-tron/native-charts","NativeChart",e),parameters:{docs:{description:{component:"NativeChart is a general component exported by @nyc-tron/native-charts. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { NativeChart as Component } from "@nyc-tron/native-charts/NativeChart";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "colors": { "series": [], "axis": "sample", "grid": "example", "label": "Example" },
    "kind": "line",
    "series": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};

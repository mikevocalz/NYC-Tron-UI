import{r as a}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const l={id:"tron-spatial-spatialentry",title:"spatial/SpatialEntry",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>a("@nyc-tron/spatial","SpatialEntry",e),parameters:{docs:{description:{component:"SpatialEntry is a general component exported by @nyc-tron/spatial. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { SpatialEntry as Component } from "@nyc-tron/spatial/SpatialEntry";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "children": <Text>Example content</Text>,
    "labels": { "enter": "sample", "exit": "sample" },
    "providers": [],
    "request": { "mode": "window" },
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},c=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,c as __namedExportsOrder,l as default};

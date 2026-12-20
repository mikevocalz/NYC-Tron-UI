import{r as o}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const i={id:"tron-ui-circularprogress",title:"UI/CircularProgress",args:{inset:24,label:"Download",value:72},argTypes:{value:{control:{type:"range",min:0,max:100}},inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>o("@nyc-tron/ui","CircularProgress",e),parameters:{docs:{description:{component:"CircularProgress is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { CircularProgress as Component } from "@nyc-tron/ui/components/feedback/CircularProgress";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "label": "Example",
    "value": 1,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},r={},m=["Default"];r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source}}};export{r as Default,m as __namedExportsOrder,i as default};

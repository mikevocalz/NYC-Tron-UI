import{r as o}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const c={id:"tron-ui-splitbutton",title:"UI/SplitButton",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","SplitButton",n),parameters:{docs:{description:{component:"SplitButton is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { SplitButton as Component } from "@nyc-tron/ui/components/shell/SplitButton";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "items": [],
    "label": "Example",
    "onPress": () => {},
    "onSelect": () => {},
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};

import{r as e}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const m={id:"tron-ui-adaptivecolumn",title:"UI/AdaptiveColumn",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>e("@nyc-tron/ui","AdaptiveColumn",o),parameters:{docs:{description:{component:"AdaptiveColumn is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { AdaptiveColumn as Component } from "@nyc-tron/ui/components/layout/AdaptiveColumns";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "minWidth": 240,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},c=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,c as __namedExportsOrder,m as default};

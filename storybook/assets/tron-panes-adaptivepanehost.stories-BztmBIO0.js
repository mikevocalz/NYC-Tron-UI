import{r as n}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const m={id:"tron-panes-adaptivepanehost",title:"panes/AdaptivePaneHost",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/panes","AdaptivePaneHost",t),parameters:{docs:{description:{component:"AdaptivePaneHost is a general component exported by @nyc-tron/panes. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { AdaptivePaneHost as Component } from "@nyc-tron/panes/AdaptivePaneHost";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "detail": <Text>Example content</Text>,
    "detailConfig": { "minWidth": 240 },
    "master": <Text>Example content</Text>,
    "masterConfig": { "present": false, "minWidth": 240, "preferredWidth": 240 },
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,m as default};

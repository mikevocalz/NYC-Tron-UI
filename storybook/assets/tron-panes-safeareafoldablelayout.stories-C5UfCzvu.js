import{r as a}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const l={id:"tron-panes-safeareafoldablelayout",title:"panes/SafeAreaFoldableLayout",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>a("@nyc-tron/panes","SafeAreaFoldableLayout",t),parameters:{docs:{description:{component:"SafeAreaFoldableLayout is a general component exported by @nyc-tron/panes. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { SafeAreaFoldableLayout as Component } from "@nyc-tron/panes/SafeAreaFoldableLayout";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "container": {x:0,y:0,width:800,height:600},
    "detail": <Text>Example content</Text>,
    "detailConfig": { "minWidth": 240 },
    "master": <Text>Example content</Text>,
    "masterConfig": { "present": false, "minWidth": 240, "preferredWidth": 240 },
    "safeAreaInsets": { "top": 1, "right": 1, "bottom": 1, "left": 1 },
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,l as default};

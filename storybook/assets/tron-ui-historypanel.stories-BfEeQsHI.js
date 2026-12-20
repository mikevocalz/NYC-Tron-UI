import{r as o}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const c={id:"tron-ui-historypanel",title:"UI/HistoryPanel",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","HistoryPanel",n),parameters:{docs:{description:{component:"HistoryPanel is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { HistoryPanel as Component } from "@nyc-tron/ui/components/shell/HistoryPanel";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "cursor": 1,
    "documentId": "example",
    "entries": [],
    "onJump": () => {},
    "revision": "sample",
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,c as default};

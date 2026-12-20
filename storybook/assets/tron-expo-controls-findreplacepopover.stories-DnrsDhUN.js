import{r as n}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const i={id:"tron-expo-controls-findreplacepopover",title:"expo-controls/FindReplacePopover",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>n("@nyc-tron/expo-controls","FindReplacePopover",o),parameters:{docs:{description:{component:"FindReplacePopover is a general component exported by @nyc-tron/expo-controls. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { FindReplacePopover as Component } from "@nyc-tron/expo-controls/FindReplacePopover";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "document": { "id": "example", "revision": "sample" },
    "onFind": () => ({ "token": "sample", "total": 100, "matches": [] }),
    "onNavigate": () => {},
    "onOpenChange": () => {},
    "onReplace": () => {},
    "open": false,
    "trigger": <Text>Open example</Text>,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},l=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,l as __namedExportsOrder,i as default};

import{r as o}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const c={id:"tron-ui-findreplacepopover",title:"UI/FindReplacePopover",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","FindReplacePopover",n),parameters:{docs:{description:{component:"FindReplacePopover is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { FindReplacePopover as Component } from "@nyc-tron/ui/components/shell/FindReplacePopover";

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
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,c as default};

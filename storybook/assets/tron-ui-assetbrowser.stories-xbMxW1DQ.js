import{r as o}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const c={id:"tron-ui-assetbrowser",title:"UI/AssetBrowser",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","AssetBrowser",n),parameters:{docs:{description:{component:"AssetBrowser is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { AssetBrowser as Component } from "@nyc-tron/ui/components/shell/AssetBrowser";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "entries": [],
    "locationId": "example",
    "onNavigate": () => {},
    "onOpen": () => {},
    "onSelectionChange": () => {},
    "path": [],
    "revision": "sample",
    "selectedIds": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,c as default};

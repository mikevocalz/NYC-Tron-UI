import{r as o}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-ui-assetbrowser",title:"UI/AssetBrowser",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","AssetBrowser",n),parameters:{docs:{description:{component:"AssetBrowser is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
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

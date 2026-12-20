import{r as n}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const l={id:"tron-ui-alertdialog",title:"UI/AlertDialog",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>n("@nyc-tron/ui","AlertDialog",o),parameters:{docs:{description:{component:"AlertDialog is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { AlertDialog as Component } from "@nyc-tron/ui/components/overlays/AlertDialog";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "confirmLabel": "Example",
    "onConfirm": () => {},
    "onOpenChange": () => {},
    "open": false,
    "title": "Example",
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,l as default};

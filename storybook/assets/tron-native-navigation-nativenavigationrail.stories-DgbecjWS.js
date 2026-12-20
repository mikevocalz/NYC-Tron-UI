import{r as t}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-native-navigation-nativenavigationrail",title:"native-navigation/NativeNavigationRail",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>t("@nyc-tron/native-navigation","NativeNavigationRail",n),parameters:{docs:{description:{component:"NativeNavigationRail is a general component exported by @nyc-tron/native-navigation. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { NativeNavigationRail as Component } from "@nyc-tron/native-navigation/NativeNavigationRail";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "items": [],
    "onSelectionChange": () => {},
    "selectedId": null,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},a={},m=["Default"];a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:"{}",...a.parameters?.docs?.source}}};export{a as Default,m as __namedExportsOrder,c as default};

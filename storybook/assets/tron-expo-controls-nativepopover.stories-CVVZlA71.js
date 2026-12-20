import{r as t}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const c={id:"tron-expo-controls-nativepopover",title:"expo-controls/NativePopover",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>t("@nyc-tron/expo-controls","NativePopover",o),parameters:{docs:{description:{component:"NativePopover is a general component exported by @nyc-tron/expo-controls. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { NativePopover as Component } from "@nyc-tron/expo-controls/NativePopover";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "accessibilityLabel": "Example",
    "children": <Text>Example content</Text>,
    "onOpenChange": () => {},
    "open": false,
    "trigger": <Text>Open example</Text>,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,c as default};

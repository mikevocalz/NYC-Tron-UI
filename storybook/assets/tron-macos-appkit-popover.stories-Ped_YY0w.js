import{r as t}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const i={id:"tron-macos-appkit-popover",title:"macos-appkit/Popover",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>t("@nyc-tron/macos-appkit","Popover",e),parameters:{docs:{description:{component:"Popover is a general component exported by @nyc-tron/macos-appkit. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { Popover as Component } from "@nyc-tron/macos-appkit/popover";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "accessibilityLabel": "Example",
    "anchor": { "x": 1, "y": 1, "width": 240, "height": 160 },
    "children": <Text>Example content</Text>,
    "onOpenChange": () => {},
    "open": false,
    "usableRegions": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},o={},m=["Default"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};export{o as Default,m as __namedExportsOrder,i as default};

import{r as o}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const i={id:"tron-macos-appkit-anchoredinspector",title:"macos-appkit/AnchoredInspector",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/macos-appkit","AnchoredInspector",n),parameters:{docs:{description:{component:"AnchoredInspector is a general component exported by @nyc-tron/macos-appkit. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { AnchoredInspector as Component } from "@nyc-tron/macos-appkit/anchored-inspector";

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
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,i as default};

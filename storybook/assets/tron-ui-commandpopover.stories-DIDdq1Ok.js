import{r as n}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const i={id:"tron-ui-commandpopover",title:"UI/CommandPopover",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>n("@nyc-tron/ui","CommandPopover",e),parameters:{docs:{description:{component:"CommandPopover is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { CommandPopover as Component } from "@nyc-tron/ui/components/overlays/CommandPopover";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "anchor": { "x": 1, "y": 1, "width": 240, "height": 160 },
    "items": [],
    "onDismiss": () => {},
    "onSelect": () => {},
    "usableRegions": [],
    "visible": false,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},o={},c=["Default"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};export{o as Default,c as __namedExportsOrder,i as default};

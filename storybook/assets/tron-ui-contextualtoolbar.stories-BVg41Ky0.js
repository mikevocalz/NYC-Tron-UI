import{r as e}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const l={id:"tron-ui-contextualtoolbar",title:"UI/ContextualToolbar",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>e("@nyc-tron/ui","ContextualToolbar",t),parameters:{docs:{description:{component:"ContextualToolbar is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { ContextualToolbar as Component } from "@nyc-tron/ui/components/shell/ContextualToolbar";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "items": [],
    "label": "Example",
    "onAction": () => {},
    "selectionKind": "sample",
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},o={},c=["Default"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};export{o as Default,c as __namedExportsOrder,l as default};

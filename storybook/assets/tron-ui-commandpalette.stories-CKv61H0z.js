import{r as t}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const i={id:"tron-ui-commandpalette",title:"UI/CommandPalette",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>t("@nyc-tron/ui","CommandPalette",n),parameters:{docs:{description:{component:"CommandPalette is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { CommandPalette as Component } from "@nyc-tron/ui/components/overlays/CommandPalette";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "anchor": { "x": 1, "y": 1, "width": 240, "height": 160 },
    "commands": [],
    "onOpenChange": () => {},
    "onSelect": () => {},
    "open": false,
    "usableRegions": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,i as default};

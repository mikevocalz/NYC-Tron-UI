import{r as n}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const l={id:"tron-ui-collapsible",title:"UI/Collapsible",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>n("@nyc-tron/ui","Collapsible",o),parameters:{docs:{description:{component:"Collapsible is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { Collapsible as Component } from "@nyc-tron/ui/components/layout/Collapsible";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "label": "Example",
    "onOpenChange": () => {},
    "open": false,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,l as default};

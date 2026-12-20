import{r as e}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const m={id:"tron-ui-unitinput",title:"UI/UnitInput",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>e("@nyc-tron/ui","UnitInput",t),parameters:{docs:{description:{component:"UnitInput is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { UnitInput as Component } from "@nyc-tron/ui/components/shell/UnitInput";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "label": "Example",
    "onCommit": () => {},
    "value": 1,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},n={},c=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,c as __namedExportsOrder,m as default};

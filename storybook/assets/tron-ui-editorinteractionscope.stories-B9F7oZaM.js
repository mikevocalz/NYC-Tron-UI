import{r as e}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-ui-editorinteractionscope",title:"UI/EditorInteractionScope",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:o=>e("@nyc-tron/ui","EditorInteractionScope",o),parameters:{docs:{description:{component:"EditorInteractionScope is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { EditorInteractionScope as Component } from "@nyc-tron/ui/components/gestures/editor-interaction-scope";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "value": null,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};

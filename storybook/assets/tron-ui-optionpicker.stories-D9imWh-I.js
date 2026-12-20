import{r as n}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-ui-optionpicker",title:"UI/OptionPicker",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:e=>n("@nyc-tron/ui","OptionPicker",e),parameters:{docs:{description:{component:"OptionPicker is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { OptionPicker as Component } from "@nyc-tron/ui/components/forms/OptionPicker";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    ...({ "label": "Example", "options": [], "onValueChange": () => {} }),
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},o={},m=["Default"];o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:"{}",...o.parameters?.docs?.source}}};export{o as Default,m as __namedExportsOrder,c as default};

import{r as o}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const c={id:"tron-ui-linkbutton",title:"UI/LinkButton",args:{inset:24,title:"View on GitHub"},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>o("@nyc-tron/ui","LinkButton",n),parameters:{docs:{description:{component:"LinkButton is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { LinkButton as Component } from "@nyc-tron/ui/components/LinkButton";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "href": "sample",
    "title": "Example",
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};

import{r as o}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const c={id:"tron-native-controls-nativevideoplayer",title:"native-controls/NativeVideoPlayer",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>o("@nyc-tron/native-controls","NativeVideoPlayer",t),parameters:{docs:{description:{component:"NativeVideoPlayer is a general component exported by @nyc-tron/native-controls. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { NativeVideoPlayer as Component } from "@nyc-tron/native-controls/NativeVideoPlayer";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "height": 160,
    "label": "Example",
    "onStatus": () => {},
    "paused": false,
    "sourceId": "example",
    "uri": "sample",
    "width": 240,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},l=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,l as __namedExportsOrder,c as default};

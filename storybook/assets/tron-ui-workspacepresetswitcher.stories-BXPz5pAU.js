import{r}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const i={id:"tron-ui-workspacepresetswitcher",title:"UI/WorkspacePresetSwitcher",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>r("@nyc-tron/ui","WorkspacePresetSwitcher",t),parameters:{docs:{description:{component:"WorkspacePresetSwitcher is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { WorkspacePresetSwitcher as Component } from "@nyc-tron/ui/components/shell/WorkspacePresetSwitcher";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "onDelete": () => {},
    "onDuplicate": () => {},
    "onRename": () => {},
    "onReset": () => {},
    "onSaveAs": () => {},
    "onSelect": () => {},
    "presets": [],
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,i as default};

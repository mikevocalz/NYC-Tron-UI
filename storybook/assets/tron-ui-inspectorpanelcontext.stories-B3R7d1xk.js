import{r}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const i={id:"tron-ui-inspectorpanelcontext",title:"UI/InspectorPanelContext",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>r("@nyc-tron/ui","InspectorPanelContext",t),parameters:{docs:{description:{component:"InspectorPanelContext is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { InspectorPanelContext } from "@nyc-tron/ui/components/shell/inspector-context";
import type { InspectorRegistryState } from "@nyc-tron/ui/components/shell/inspector-model";

export default function Example() {
  const registry = React.useRef<StoreApi<InspectorRegistryState> | null>(null);
  if (!registry.current) registry.current = createStore<InspectorRegistryState>(()=>({rows:{}}));
  return <InspectorPanelContext value={{query:"",registry:registry.current}}><Text>Inspector content</Text></InspectorPanelContext>;
}
`,language:"tsx"}}}},e={},m=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,m as __namedExportsOrder,i as default};

import{r as i}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const l={id:"tron-ui-navigationrail",title:"UI/NavigationRail",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>i("@nyc-tron/ui","NavigationRail",t),parameters:{docs:{description:{component:"NavigationRail is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { Text } from "react-native";
import { create } from "zustand";
import { NavigationRail } from "@nyc-tron/ui/components/NavigationRail";

const useSelection = create<{selected: string; select: (id:string) => void}>(set => ({selected: "overview", select: selected => set({selected})}));
export default function Example() {
  const selected = useSelection(s => s.selected);
  const select = useSelection(s => s.select);
  const rail = <NavigationRail edge="left" items={[{id:"overview",label:"Overview"},{id:"details",label:"Details"}]} selectedId={selected} onSelectionChange={select} />;
  return rail;
}
`,language:"tsx"}}}},e={},d=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,d as __namedExportsOrder,l as default};

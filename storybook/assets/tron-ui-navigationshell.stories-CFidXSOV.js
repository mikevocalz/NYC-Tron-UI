import{r as n}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const c={id:"tron-ui-navigationshell",title:"UI/NavigationShell",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/ui","NavigationShell",t),parameters:{docs:{description:{component:"NavigationShell is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { Text } from "react-native";
import { create } from "zustand";
import { NavigationRail, NavigationShell } from "@nyc-tron/ui/components/NavigationRail";

const useSelection = create<{selected: string; select: (id:string) => void}>(set => ({selected: "overview", select: selected => set({selected})}));
export default function Example() {
  const selected = useSelection(s => s.selected);
  const select = useSelection(s => s.select);
  const rail = <NavigationRail edge="left" items={[{id:"overview",label:"Overview"},{id:"details",label:"Details"}]} selectedId={selected} onSelectionChange={select} />;
  return <NavigationShell edge="left" rail={rail}><Text>{selected}</Text></NavigationShell>;
}
`,language:"tsx"}}}},e={},d=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,d as __namedExportsOrder,c as default};

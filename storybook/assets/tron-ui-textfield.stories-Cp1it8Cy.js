import{r as a}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const u={id:"tron-ui-textfield",title:"UI/TextField",args:{inset:24,label:"Project name",placeholder:"Weekend plans",editable:!0},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>a("@nyc-tron/ui","TextField",t),parameters:{docs:{description:{component:"TextField is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { create } from "zustand";
import { TextField } from "@nyc-tron/ui/components/TextField";

const useDraft = create<{ value: string; setValue: (value: string) => void }>((set) => ({ value: "", setValue: (value) => set({value}) }));
export default function Example() {
  const value = useDraft(s => s.value);
  const setValue = useDraft(s => s.setValue);
  return <TextField id="name" label="Project name" value={value} onChangeText={setValue} />;
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,u as default};

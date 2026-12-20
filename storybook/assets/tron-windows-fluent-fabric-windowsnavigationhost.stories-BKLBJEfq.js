import{r as t}from"./bundle-BNpXv_g3.js";import"./iframe-DShoY20j.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-VAaTOENx.js";import"./index-BrdOKDe3.js";import"./index-DkS8LcDw.js";const c={id:"tron-windows-fluent-fabric-windowsnavigationhost",title:"windows-fluent-fabric/WindowsNavigationHost",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:i=>t("@nyc-tron/windows-fluent-fabric","WindowsNavigationHost",i),parameters:{docs:{description:{component:"WindowsNavigationHost is a general component exported by @nyc-tron/windows-fluent-fabric. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { WindowsNavigationHost } from "@nyc-tron/windows-fluent-fabric/navigation-host";
import { createWindowsNavigationBinding } from "@nyc-tron/windows-fluent-fabric/navigation-binding";

// Requires the real RNW 0.85 Fabric native host.
export default function Example() {
  const binding = React.useRef<ReturnType<typeof createWindowsNavigationBinding> | null>(null);
  if (!binding.current) {
    binding.current = createWindowsNavigationBinding();
    binding.current.transport.setDestinations([{id:"overview",label:"Overview"}], []);
    binding.current.transport.setSelectedId("overview");
  }
  React.useEffect(() => () => binding.current?.dispose(), []);
  return <WindowsNavigationHost binding={binding.current} style={{width:300,height:420}} />;
}
`,language:"tsx"}}}},n={},p=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,p as __namedExportsOrder,c as default};

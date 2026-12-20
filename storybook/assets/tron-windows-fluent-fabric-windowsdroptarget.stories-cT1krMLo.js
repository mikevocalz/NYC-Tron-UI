import{r as t}from"./bundle-qWFwdwVA.js";import"./iframe-DNxqaXlc.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DUm6Sx3C.js";import"./index-BgkN0EC9.js";import"./index-B-AQHIBs.js";const c={id:"tron-windows-fluent-fabric-windowsdroptarget",title:"windows-fluent-fabric/WindowsDropTarget",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>t("@nyc-tron/windows-fluent-fabric","WindowsDropTarget",r),parameters:{docs:{description:{component:"WindowsDropTarget is a general component exported by @nyc-tron/windows-fluent-fabric. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { AppRegistry, Text } from "react-native";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { createWindowRegistry } from "@nyc-tron/core/window-lifecycle";
import { createWindowsWindowHost, type WindowsWindowHost } from "@nyc-tron/windows-fluent-fabric/windows";
import { WindowsDropTarget } from "@nyc-tron/windows-fluent-fabric/drag-drop";

const model = createStore(() => ({registry:createWindowRegistry(),ready:false,error:""}));
// Requires a real RNW 0.85 Fabric host with the desktop native module.
export default function Example() {
  const host = React.useRef<WindowsWindowHost | null>(null);
  const ready = useStore(model,s=>s.ready);
  const error = useStore(model,s=>s.error);
  React.useEffect(() => {
    let live = true;
    void createWindowsWindowHost({primaryWindowId:"main",componentName:"TronDocsExample",
      owner:{getState:()=>model.getState().registry,commit:registry=>model.setState({registry})},
      onCloseRequested:request=>{void host.current?.resolveClose(request,false)}
    }).then(value=>{if(!live){void value.dispose();return}host.current=value;model.setState({ready:true})}).catch(error=>model.setState({error:String(error)}));
    return () => {live=false;void host.current?.dispose();host.current=null;};
  },[]);
  if (!ready || !host.current) return <Text>{error || "Connecting to the native host…"}</Text>;
  return <WindowsDropTarget host={host.current} windowId="main" scopeId="example-document" label="Example drop target" approve={() => false} />;
}
AppRegistry.registerComponent("TronDocsExample",()=>Example);
`,language:"tsx"}}}},e={},p=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,p as __namedExportsOrder,c as default};

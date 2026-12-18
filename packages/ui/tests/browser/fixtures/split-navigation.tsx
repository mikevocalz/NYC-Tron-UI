import React, {useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {Pressable,Text,View} from "react-native";
import {SplitView, type SplitHostCommands} from "@nyc-tron/panes/SplitView";
import {AdaptiveSplitView} from "@nyc-tron/panes/AdaptiveSplitView";
import {AdaptiveSplitView as Inline} from "@nyc-tron/panes";

function Example(){
  const [compact,resize]=useState(false);
  const [open,inspect]=useState(false);
  const nav=useRef<SplitHostCommands>(null);
  const button=(title:string,onPress:()=>void)=>
    <Pressable accessibilityRole="button" onPress={onPress}><Text>{title}</Text></Pressable>;
  return <View style={{flex:1}}>
    {button("Resize",()=>resize(!compact))}
    {button("Inspect",()=>inspect(true))}
    {button("Show directory",()=>nav.current?.show("primary"))}
    {button("Show route",()=>nav.current?.show("secondary"))}
    <Text>{open?"Inspecting":"Closed"}</Text>
    <View style={{width:compact?390:1100,height:380}}>
      <SplitView ref={nav} showInspector={open} onInspectorHide={()=>inspect(false)}>
        <SplitView.Column><Text>Directory</Text></SplitView.Column>
        <SplitView.Column><Text>Records</Text></SplitView.Column>
        <SplitView.Content stackIntegration />
        <SplitView.Inspector><Text>Audit panel</Text></SplitView.Inspector>
      </SplitView>
    </View>
    <View style={{width:760,height:180}}>
      <Inline>
        <AdaptiveSplitView.Column><Text>Inline list</Text></AdaptiveSplitView.Column>
        <AdaptiveSplitView.Content><Text>Inline detail</Text></AdaptiveSplitView.Content>
      </Inline>
    </View>
  </View>;
}
createRoot(document.getElementById("root")!).render(<Example/>);

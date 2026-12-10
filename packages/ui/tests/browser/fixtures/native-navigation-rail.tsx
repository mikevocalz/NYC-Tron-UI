import { useEffect } from "react";
import { AppRegistry, Pressable, Text, View } from "react-native";
import { create } from "zustand";
import { NativeNavigationRail } from "@nyc-tron/native-navigation/NativeNavigationRail";

const params=new URLSearchParams(location.search);
const candidates=[
 {id:"home",label:"Home",glyph:"⌂"},
 {id:"blocked",label:"Blocked",disabled:true},
 {id:"search",label:"Search"},
 {id:"activity",label:"Activity"},
 {id:"help",label:"Help"},
] as const;
const useFixture=create<{
 selected:string|null;
 requests:string[];
 disableSearch:boolean;
}>(()=>({selected:params.get("selected")==="none"?null:params.get("selected")??"home",requests:[],disableSearch:false}));

function App(){
 const state=useFixture();
 useEffect(()=>{
  const disable=()=>useFixture.setState({disableSearch:true});
  window.addEventListener("disable-native-rail-search",disable);
  return ()=>window.removeEventListener("disable-native-rail-search",disable);
 },[]);
 return <View style={{gap:8,padding:24,direction:params.get("dir")==="rtl"?"rtl":"ltr"}}>
  <Pressable accessibilityRole="button" onPress={()=>{}}><Text>Before rail</Text></Pressable>
  <NativeNavigationRail items={candidates.map(item=>({...item,
    disabled:("disabled" in item&&item.disabled)||(item.id==="search"&&state.disableSearch),
  }))} selectedId={state.selected}
   onSelectionChange={id=>useFixture.setState(current=>({
    selected:id==="help"?current.selected:id,requests:[...current.requests,id],
   }))}
   enabled={params.get("enabled")!=="false"}
   activeColor="#B2A7FF" foregroundColor="#252331" backgroundColor="#FFFFFF" height={112} width={92} />
  <Pressable accessibilityRole="button" onPress={()=>{}}><Text>After rail</Text></Pressable>
  <Text testID="native-rail-requests">{state.requests.join(", ")||"None"}</Text>
 </View>;
}

AppRegistry.registerComponent("native-navigation-rail",()=>App);
AppRegistry.runApplication("native-navigation-rail",{rootTag:document.getElementById("root")});

import { useEffect } from "react";
import { AppRegistry, Pressable, Text, TextInput, View } from "react-native";
import { create } from "zustand";
import { NavigationRail, NavigationShell } from "../../../src/components/NavigationRail.tsx";

const items = [
  {id:"alpha", label:"Alpha", icon:<Text testID="rail-decorative-icon">A</Text>},
  {id:"blocked", label:"Blocked", disabled:true},
  {id:"settings", label:new URLSearchParams(location.search).get("settingsLabel") ?? "Settings"},
  {id:"help", label:"Help"},
];
type Fixture = {
  selected: string | null;
  requested?: string;
  requestCount: number;
  direction: "ltr" | "rtl";
  edge: "left" | "right";
  selection: "controlled" | "uncontrolled" | "disabled";
  shellOverride: boolean;
  unstyled: boolean;
  width?: number;
  collapsed: boolean;
  mutation: "disable" | "remove" | "disable-all" | "restore";
  blurs: number;
};
function fixture(search:string):Fixture {
  const params = new URLSearchParams(search);
  return {
    selected:params.get("selected")==="none" ? null : params.get("selected") ?? "alpha",
    direction:params.get("dir")==="rtl" ? "rtl" : "ltr",
    edge:params.get("edge")==="left" ? "left" : "right",
    selection:params.get("mode")==="uncontrolled" ? "uncontrolled" : params.get("mode")==="disabled" ? "disabled" : "controlled",
    shellOverride:params.get("override")==="ltr",
    unstyled:params.get("unstyled")==="true",
    width:params.has("width") ? Number(params.get("width")) : undefined,
    collapsed:params.get("expanded")!=="true",
    mutation:"restore",
    blurs:0,
    requestCount:0,
  };
}
const useFixture = create<Fixture>(() => fixture(location.search));

const theme = new URLSearchParams(location.search).get("theme");

function App() {
  const state = useFixture();
  useEffect(()=>{
    const mutate=(event:Event)=>useFixture.setState({mutation:(event as CustomEvent<Fixture["mutation"]>).detail});
    window.addEventListener("mutate-rail",mutate);
    return ()=>window.removeEventListener("mutate-rail",mutate);
  },[]);
  const destinations = items.filter(item=>state.mutation!=="remove"||item.id!=="settings").map(item=>({
    ...item, disabled:item.disabled||state.selection==="disabled"||state.mutation==="disable-all"||
      (state.mutation==="disable"&&item.id==="settings"),
  }));
  return <View {...{className:theme==="dark"?"dark":undefined}} style={{padding:24}}>
    <Pressable accessibilityRole="button" onPress={() => useFixture.setState(s=>({direction:s.direction==="rtl"?"ltr":"rtl"}))}><Text>Toggle direction</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => useFixture.setState(s=>({edge:s.edge==="right"?"left":"right"}))}><Text>Switch edge</Text></Pressable>
    <Text testID="rail-request">{state.requested ?? "No request"}</Text>
    <Text testID="rail-request-count">{state.requestCount}</Text>
    <Text testID="rail-blurs">{state.blurs}</Text>
    <View style={{height:240,direction:state.direction}}>
      <NavigationShell testID="rail-shell" edge={state.edge} isRTL={state.shellOverride?false:undefined}
        rail={<NavigationRail testID="fixture-rail" accessibilityLabel="Workspace sections"
          edge={state.edge==="right"?"left":"right"} collapsed={state.collapsed} unstyled={state.unstyled}
          style={state.width===undefined?undefined:{width:state.width}}
          items={destinations}
          onBlur={()=>useFixture.setState(({blurs})=>({blurs:blurs+1}))}
          {...(state.selection==="uncontrolled"?{defaultSelectedId:state.selected}:{selectedId:state.selected})}
          onSelectionChange={id=>useFixture.setState(s=>({requested:id,requestCount:s.requestCount+1,selected:id==="help"?s.selected:id}))} />}>
        <View testID="rail-content">
          <Text>المشروع</Text>
          <TextInput accessibilityLabel="Draft" />
        </View>
      </NavigationShell>
    </View>
    <Pressable accessibilityRole="button"><Text>After workspace</Text></Pressable>
  </View>;
}
AppRegistry.registerComponent("navigation-rail", () => App);
AppRegistry.runApplication("navigation-rail", {rootTag:document.getElementById("root")});

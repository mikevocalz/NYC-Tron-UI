import {useRef} from "react";
import {AppRegistry,Pressable,ScrollView,Text,TextInput,View,type ComponentRef} from "react-native";
import {create} from "zustand";
import {Dialog} from "@nyc-tron/ui/components/overlays/Dialog";
import {Sheet,type SheetController} from "@nyc-tron/ui/components/overlays/Sheet";

const useFixture=create(()=>({open:false,accept:false,request:"none",route:false}));
const snaps=["half","full"] as const;

function Action({name,run}:{name:string;run:()=>void}){
  return <Pressable accessibilityRole="button" onPress={run}
    style={{padding:12,alignSelf:"flex-start"}}><Text style={{color:"var(--color-text)"}}>{name}</Text></Pressable>;
}
function Content(){
  return <>
    <TextInput style={{color:"var(--color-text)"}} placeholderTextColor="var(--color-text-muted)" accessibilityLabel="Starting point" placeholder="Search locations"/>
    <View style={{height:500}}/>
    <TextInput style={{color:"var(--color-text)"}} placeholderTextColor="var(--color-text-muted)" accessibilityLabel="Destination" placeholder="Enter destination"/>
  </>;
}
function Fixture(){
  const uncontrolled=useRef<SheetController>(null);
  const controlled=useRef<SheetController>(null);
  const nested=useRef<SheetController>(null);
  const tiny=useRef<SheetController>(null);
  const root=useRef<ComponentRef<typeof View>>(null);
  const {open,accept,request,route}=useFixture();
  return <View>
    <Action name="Plan a route" run={()=>uncontrolled.current?.present()}/>
    <Action name="Plan a full-screen route" run={()=>uncontrolled.current?.present(1)}/>
    <Action name="Request controlled sheet" run={()=>controlled.current?.present()}/>
    <Action name="Open tiny sheet" run={()=>tiny.current?.present()}/>
    <Action name="Open route editor" run={()=>useFixture.setState({route:true})}/>
    <Action name="Accept controlled changes" run={()=>useFixture.setState({accept:true})}/>
    <Text testID="sheet-request">{request}</Text>
    <Sheet ref={root} controllerRef={uncontrolled} title="Plan a route" closeLabel="Close route planner"
      testID="route-sheet" snapPoints={snaps} bodyMode="custom"
      style={{borderTopWidth:2}}>
      <ScrollView style={{flex:1}} keyboardShouldPersistTaps="handled" testID="route-scroll">
        <Action name="Expand route" run={()=>uncontrolled.current?.snapToIndex(1)}/>
        <Action name="Collapse route" run={()=>uncontrolled.current?.snapToIndex(0)}/>
        <Action name="Dismiss route" run={()=>uncontrolled.current?.dismiss()}/>
        <Content/>
      </ScrollView>
    </Sheet>
    <Sheet controllerRef={controlled} open={open} dismissible={false}
      onOpenChange={next=>useFixture.setState({request:String(next),...(accept?{open:next}:{})})}
      title="Review changes" closeLabel="Close review" snapPoints={snaps}>
      <Action name="Dismiss review" run={()=>controlled.current?.dismiss()}/>
    </Sheet>
    <Sheet controllerRef={tiny} title="Tiny stop" closeLabel="Close tiny stop" dismissible={false}
      snapPoints={[{height:1}]} testID="tiny-stop" />
    <Dialog open={route} onOpenChange={next=>useFixture.setState({route:next})} title="Route editor">
      <Action name="Open nested sheet" run={()=>nested.current?.present()}/>
      <Sheet controllerRef={nested} title="Add a stop" closeLabel="Close stop picker">
        <Action name="Dismiss stop picker" run={()=>nested.current?.dismiss()}/>
      </Sheet>
    </Dialog>
  </View>;
}
AppRegistry.registerComponent("acceptance",()=>Fixture);
AppRegistry.runApplication("acceptance",{rootTag:document.getElementById("root")});

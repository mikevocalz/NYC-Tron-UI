import {useLayoutEffect,useRef} from "react";
import {Modal,Pressable,View,useWindowDimensions} from "react-native";
import {joinClasses} from "../styles.ts";
import {useLocalStore} from "../useLocalStore.ts";
import {useReturnFocus} from "./return-focus.ts";
import {SheetSurface,useSheet} from "./Sheet.shared.tsx";
import {
  adjacentSheetSnap,nearestSheetSnap,requireSheetTitle,SHEET_HEADER_MIN,
  SHEET_TARGET_SIZE,visibleSheetSnapHeight,
} from "./sheet-model.ts";
import {useTargetSize} from "../theme/theme-context.ts";
import type {SheetProps} from "./Sheet.types.ts";

export type {SheetController,SheetProps,SheetSnapPoint} from "./Sheet.types.ts";

/** Use the QNX renderer's Modal and responder events without a DOM or an Expo UI host. */
export function Sheet(props:SheetProps){
  const {visible,index,revision,snaps,commands,dismissSystem}=useSheet(props);
  const name=requireSheetTitle(props.title);
  useReturnFocus(visible,props.returnFocusRef);
  const {height,width}=useWindowDimensions();
  // The grip and close control grow with the theme target; 44 without a provider.
  const targetSize=Math.max(SHEET_TARGET_SIZE,useTargetSize());
  const [header,headerStore]=useLocalStore(()=>SHEET_HEADER_MIN-SHEET_TARGET_SIZE+targetSize);
  const [preview,previewStore]=useLocalStore<number|null>(()=>null);
  const measured=useRef(0);
  const drag=useRef<{y:number;height:number}|null>(null);
  const dismissible=props.dismissible??true;
  const adjustable=(snaps?.length??0)>1;
  const showGrip=dismissible&&height>=header+targetSize;
  const minimum=header+(showGrip?targetSize:0);
  const heights=snaps?.map(point=>visibleSheetSnapHeight(point,height,minimum))??[];
  const rank=heights.map((value,i)=>({value,i})).sort((a,b)=>a.value-b.value)
    .findIndex(item=>item.i===index)+1;
  const select=(key:string)=>commands.snapToIndex(adjacentSheetSnap(heights,index,key));
  const cancel=()=>{
    drag.current=null;
    previewStore.set(null);
  };
  // A resize or external controller command invalidates the gesture origin.
  const layout=heights.join(",");
  useLayoutEffect(()=>{
    drag.current=null;
    previewStore.set(null);
  },[visible,revision,width,height,layout,showGrip,previewStore]);

  const handle=showGrip?<View
    accessible={adjustable} focusable={adjustable}
    accessibilityRole={adjustable?"adjustable":undefined}
    accessibilityLabel={adjustable?props.snapLabel??"Sheet height":undefined}
    accessibilityValue={adjustable?{min:1,max:heights.length,now:rank}:undefined}
    accessibilityActions={adjustable?[{name:"increment"},{name:"decrement"}]:undefined}
    onAccessibilityAction={({nativeEvent:{actionName}})=>{
      if(actionName==="increment")select("ArrowUp");
      if(actionName==="decrement")select("ArrowDown");
    }}
    onKeyDown={event=>{
      const {key}=event.nativeEvent as {key:string};
      if(!adjustable||!["ArrowUp","ArrowDown","Home","End"].includes(key))return;
      event.preventDefault?.();
      event.stopPropagation?.();
      select(key);
    }}
    onStartShouldSetResponder={()=>true}
    onResponderGrant={({nativeEvent:{pageY}})=>{
      drag.current={y:pageY,height:heights[index]??measured.current};
    }}
    onResponderMove={({nativeEvent:{pageY}})=>{
      const start=drag.current;
      if(!start||Math.abs(pageY-start.y)<8&&previewStore.get()===null)return;
      previewStore.set(Math.max(minimum,Math.min(height,start.height+start.y-pageY)));
    }}
    onResponderTerminate={cancel}
    onResponderRelease={({nativeEvent:{pageY}})=>{
      const start=drag.current;
      cancel();
      if(!start||Math.abs(pageY-start.y)<8)return;
      const target=start.height+start.y-pageY;
      const threshold=heights.length?Math.min(...heights)-targetSize:start.height/2;
      if(dismissible&&target<threshold)dismissSystem();
      else if(heights.length)commands.snapToIndex(nearestSheetSnap(heights,target,index));
    }}
    style={{height:targetSize,alignItems:"center",justifyContent:"center"}}>
    <View pointerEvents="none" style={{width:40,height:4,borderRadius:2}} {...{className:"bg-text-muted"}}/>
  </View>:undefined;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={dismissSystem}>
      <View style={{flex:1,justifyContent:"flex-end"}} accessibilityViewIsModal
        onAccessibilityEscape={dismissSystem}>
        <Pressable accessible={false} focusable={false} onPress={dismissSystem}
          style={{position:"absolute",top:0,right:0,bottom:0,left:0}}
          {...{className:"bg-surface-sunken opacity-80"}}/>
        <View accessibilityLabel={name} testID={props.testID?props.testID+"-panel":undefined}
          onLayout={event=>{measured.current=event.nativeEvent.layout.height;}}
          style={{maxHeight:height,height:preview??heights[index],overflow:"hidden"}}
          {...{className:joinClasses(!props.unstyled&&"rounded-t-card bg-surface-raised")}}>
          <SheetSurface props={props} onClose={commands.dismiss} handle={handle}
            fill={!!snaps||preview!==null}
            onHeaderLayout={event=>headerStore.set(Math.max(targetSize,event.nativeEvent.layout.height))}/>
        </View>
      </View>
    </Modal>
  );
}

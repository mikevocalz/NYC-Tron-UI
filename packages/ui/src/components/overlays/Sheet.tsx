/*
 * Behaviour adapted from NYC-MON packages/ui/BottomSheet.tsx (MIT),
 * mikevocalz/nyc-mon commit 5ed8cf8322c685c86dbe03f4ac7b801255d1b907.
 * Copyright (c) 2025 Gursel Cakar, MIT. Notices: THIRD_PARTY_NOTICES.md.
 * Modified for NYC-Tron UI (2026-11): Tron token classes instead of the
 * NYC-MON night facade, controlled `open` / `onOpenChange`, app-set snap
 * points, `dismissible`, and the web dialog named by the title.
 */
import {useEffect,useRef,useSyncExternalStore,type ComponentRef} from "react";
import {Modal,Platform,Pressable,View,type ViewProps} from "react-native";
import {joinClasses} from "../styles.ts";
import {useLocalStore} from "../useLocalStore.ts";
import {useRestoreFocus} from "./focus-restore.ts";
import {closeOnEscapeRelease} from "./escape-key.ts";
import {SheetSurface,useSheet} from "./Sheet.shared.tsx";
import {adjacentSheetSnap,nearestSheetSnap,requireSheetTitle,SHEET_HEADER_MIN,SHEET_TARGET_SIZE,sheetViewport,visibleSheetSnapHeight} from "./sheet-model.ts";
import {useTargetSize} from "../theme/theme-context.ts";
import type {SheetProps} from "./Sheet.types.ts";

export type {SheetController,SheetProps,SheetSnapPoint} from "./Sheet.types.ts";

const subscribeViewport=(notify:()=>void)=>{
  if(typeof window==="undefined")return ()=>{};
  const viewport=window.visualViewport;
  window.addEventListener("resize",notify);
  viewport?.addEventListener("resize",notify);
  viewport?.addEventListener("scroll",notify);
  return ()=>{
    window.removeEventListener("resize",notify);
    viewport?.removeEventListener("resize",notify);
    viewport?.removeEventListener("scroll",notify);
  };
};
const readViewport=()=>{
  if(typeof window==="undefined")return "0:0";
  const layout=window.innerHeight,visual=window.visualViewport;
  const {height,bottom}=sheetViewport(layout,visual?.height??layout,visual?.offsetTop??0);
  return `${height}:${bottom}`;
};
const serverViewport=()=>"0:0";
const DRAG_THRESHOLD=8;

type Drag={id:number;startY:number;startHeight:number};

/** Browser sheet. React Native Web's Modal owns the portal and tab trap; the sheet closes on Escape itself. */
export function Sheet(props:SheetProps){
  const model=useSheet(props);
  const {visible,index,snaps,commands,dismissSystem}=model;
  const name=requireSheetTitle(props.title);
  const dismissible=props.dismissible??true;
  // The grip and close control grow with the theme target; 44 without a provider.
  const targetSize=Math.max(SHEET_TARGET_SIZE,useTargetSize());
  useRestoreFocus(visible);
  const [height=0,bottom=0]=useSyncExternalStore(subscribeViewport,readViewport,serverViewport).split(":").map(Number);
  const [headerHeight,headerStore]=useLocalStore(()=>SHEET_HEADER_MIN-SHEET_TARGET_SIZE+targetSize);
  const resizing=(snaps?.length??0)>1;
  const showGrip=(dismissible||resizing)&&height>=headerHeight+targetSize;
  const minimum=headerHeight+(showGrip?targetSize:0);
  const heights=snaps?.map(point=>visibleSheetSnapHeight(point,height,minimum))??[];
  const [dragHeight,dragStore]=useLocalStore<number|null>(()=>null);
  const panel=useRef<ComponentRef<typeof View>|null>(null);
  const drag=useRef<Drag|null>(null);
  const [gripNode,setGripNode]=useLocalStore<ComponentRef<typeof View>|null>(()=>null);
  const latest=useRef({height,index,heights,dismissible,dismissSystem,commands,targetSize});
  useEffect(()=>{latest.current={height,index,heights,dismissible,dismissSystem,commands,targetSize};});
  useEffect(()=>{
    if(!visible||!gripNode)return;
    // React Native Web does not forward every PointerEvent prop. The grip's
    // DOM node owns capture so dragging can end outside its bounds.
    const target=gripNode as unknown as HTMLElement;
    const down=(event:PointerEvent)=>{
      if(event.button!==0||drag.current)return;
      const node=panel.current as unknown as HTMLElement|null;
      if(!node)return;
      drag.current={id:event.pointerId,startY:event.clientY,startHeight:node.getBoundingClientRect().height};
      target.setPointerCapture(event.pointerId);
    };
    const move=(event:PointerEvent)=>{
      const current=drag.current;
      if(!current||current.id!==event.pointerId)return;
      const delta=event.clientY-current.startY;
      if(Math.abs(delta)<DRAG_THRESHOLD&&dragStore.get()===null)return;
      dragStore.set(Math.max(0,Math.min(latest.current.height,current.startHeight-delta)));
    };
    const release=(event:PointerEvent)=>{
      const current=drag.current;
      if(!current||current.id!==event.pointerId)return;
      drag.current=null;
      const value=dragStore.get();
      dragStore.set(null);
      if(value===null||event.type!=="pointerup")return;
      const next=latest.current;
      const floor=next.heights.length?Math.max(0,Math.min(...next.heights)-next.targetSize):current.startHeight/2;
      if(next.dismissible&&value<floor){next.dismissSystem();return;}
      if(next.heights.length)next.commands.snapToIndex(nearestSheetSnap(next.heights,value,next.index));
    };
    target.addEventListener("pointerdown",down);
    target.addEventListener("pointermove",move);
    target.addEventListener("pointerup",release);
    target.addEventListener("pointercancel",release);
    target.addEventListener("lostpointercapture",release);
    return ()=>{
      target.removeEventListener("pointerdown",down);
      target.removeEventListener("pointermove",move);
      target.removeEventListener("pointerup",release);
      target.removeEventListener("pointercancel",release);
      target.removeEventListener("lostpointercapture",release);
      drag.current=null;
      dragStore.set(null);
    };
  },[visible,gripNode,dragStore]);
  // A viewport resize can leave the focused input outside the shortened scroll body.
  useEffect(()=>{
    if(!visible||bottom===0||Platform.OS!=="web")return;
    const node=panel.current as unknown as HTMLElement|null;
    const focused=document.activeElement;
    if(focused instanceof HTMLElement&&node?.contains(focused))focused.scrollIntoView({block:"nearest"});
  },[visible,height,bottom]);
  const onSnapKey:ViewProps["onKeyDown"]=event=>{
    const {key}=(event.nativeEvent??event) as {key:string};
    if(!["ArrowUp","ArrowDown","Home","End"].includes(key))return;
    event.preventDefault();
    commands.snapToIndex(adjacentSheetSnap(heights,index,key));
  };
  const order=heights.map((h,i)=>({h,i})).sort((a,b)=>a.h-b.h);
  const rank=order.findIndex(p=>p.i===index)+1;
  const handle=showGrip?<View
    ref={setGripNode.set}
    role={resizing?"slider":undefined} aria-hidden={!resizing}
    aria-label={resizing?props.snapLabel??"Sheet height":undefined}
    aria-orientation={resizing?"vertical":undefined}
    aria-valuemin={resizing?1:undefined} aria-valuemax={resizing?heights.length:undefined} aria-valuenow={resizing?rank:undefined}
    tabIndex={resizing?0:-1} onKeyDown={resizing?onSnapKey:undefined}
    style={targetSize>SHEET_TARGET_SIZE?{height:targetSize}:undefined}
    {...{className:"h-11 shrink-0 touch-none cursor-grab items-center justify-center focus-visible:ring-2 focus-visible:ring-focus forced-colors:focus-visible:outline"}}>
    <View style={{flexShrink:0}} {...{className:"h-1 w-10 rounded-full bg-text-muted forced-colors:border"}}/>
  </View>:undefined;
  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={dismissSystem} aria-label={name}>
      <View style={{flex:1,justifyContent:"flex-end"}} onKeyDown={event=>{
        // Portal events also bubble through their React owners. The covered
        // dialog must not trap Tab or dismiss when this sheet owns the key.
        const data=(event.nativeEvent??event) as {key:string;repeat?:boolean};
        if(data.key==="Tab")event.stopPropagation();
        // Stopping the keydown here also keeps it from the Modal's own
        // document listener, so the sheet closes itself on the release.
        else if(data.key==="Escape")closeOnEscapeRelease(event,data,dismissSystem);
      }}>
        <Pressable onPress={dismissSystem} focusable={false} aria-hidden
          style={{position:"absolute",top:0,right:0,bottom:0,left:0}} {...{className:"bg-surface-sunken opacity-80"}}/>
        <View ref={panel} testID={props.testID?props.testID+"-panel":undefined}
          style={{maxHeight:height||"100%",height:dragHeight??heights[index],marginBottom:bottom,minHeight:0}}
          {...{className:joinClasses("overflow-hidden",!props.unstyled&&"rounded-t-card bg-surface-raised",
            dragHeight===null&&"motion-safe:transition-[height] motion-reduce:transition-none")}}>
          <SheetSurface props={props} onClose={commands.dismiss} handle={handle} fill={!!snaps||dragHeight!==null}
            onHeaderLayout={event=>headerStore.set(Math.max(targetSize,event.nativeEvent.layout.height))}/>
        </View>
      </View>
    </Modal>
  );
}

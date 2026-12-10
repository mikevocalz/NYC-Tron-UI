import { useLayoutEffect, useRef, useSyncExternalStore, type ComponentRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { defaultIndicatorColor, resolveRailDimensions, validateNavigationItems } from "./navigation-model.js";
import { nextRailTab, railTabStop } from "./rail-focus.js";
import type { NativeRailProps } from "./NativeNavigationRail.types.js";

function createFocusStore(){
  let current:string|null=null;
  const listeners=new Set<()=>void>();
  return {
    get:()=>current,
    set(id:string|null){
      if(id===current)return;
      current=id;
      for(const listener of [...listeners])listener();
    },
    subscribe(listener:()=>void){
      listeners.add(listener);
      return ()=>{listeners.delete(listener);};
    },
  };
}
const serverFocus=()=>null;
type KeyEvent={
  key?:string; altKey?:boolean; ctrlKey?:boolean; metaKey?:boolean; shiftKey?:boolean; repeat?:boolean;
  preventDefault():void;
};
const modified=(key:Partial<KeyEvent>)=>key.altKey||key.ctrlKey||key.metaKey||key.shiftKey;

/** Functional RN web presentation; web app shell should use its normal header. */
export function NativeNavigationRail({
 items,selectedId,onSelectionChange,expanded=false,enabled=true,
 width,height,foregroundColor,backgroundColor,activeColor,indicatorColor
}:NativeRailProps){
 validateNavigationItems(items,selectedId);
 const dimensions=resolveRailDimensions(expanded,width,height);
 const indicator=indicatorColor??defaultIndicatorColor(activeColor);
 const root=useRef<ComponentRef<typeof View>|null>(null);
 const tabs=useRef<(ComponentRef<typeof Pressable>|null)[]>([]);
 const focusStore=useRef<ReturnType<typeof createFocusStore>|null>(null);
 if(!focusStore.current)focusStore.current=createFocusStore();
 const focus=focusStore.current;
 const focused=useSyncExternalStore(focus.subscribe,focus.get,serverFocus);

 const candidates=items.flatMap((item,index)=>enabled&&!item.disabled?[index]:[]);
 const activeIndex=items.findIndex(item=>item.id===selectedId);
 const focusedIndex=items.findIndex(item=>item.id===focused);
 const focusedAvailable=candidates.includes(focusedIndex);
 const stop=railTabStop(candidates,focusedIndex,activeIndex);

 useLayoutEffect(()=>{
  if(focused===null||focusedAvailable)return;
  focus.set(null);
  const host=root.current;
  if(!(host instanceof Element))return;
  const document=host.ownerDocument;
  const activeElement=document.activeElement;
  const inRail=activeElement!==null&&host.contains(activeElement);
  // Removing a focused DOM node can leave focus on body without bubbling blur.
  if(!inRail&&activeElement!==document.body&&activeElement!==document.documentElement)return;
  if(stop!==undefined)tabs.current[stop]?.focus();
  else if(inRail&&activeElement instanceof HTMLElement)activeElement.blur();
 },[focus,focused,focusedAvailable,stop]);

 const activate=(index:number)=>{
  const item=items[index];
  if(enabled&&item&&!item.disabled&&item.id!==selectedId)onSelectionChange(item.id);
 };
 const onKeyDown=(index:number)=>(event:KeyEvent)=>{
  if(modified(event)||!candidates.includes(index))return;
  if(event.key==="Enter"||event.key===" "||event.key==="Spacebar"){
    // Judge modifiers at keydown, before any modifier is released.
    event.preventDefault();
    if(!event.repeat)activate(index);
    return;
  }
  const next=nextRailTab(candidates,index,event.key??"");
  if(next===undefined)return;
  event.preventDefault();
  tabs.current[next]?.focus();
 };

 return <View ref={root} style={{...dimensions,backgroundColor,alignItems:"stretch"}}>
  <ScrollView accessibilityRole="tablist" tabIndex={-1} {...{"aria-orientation":"vertical"}}
    onBlur={event=>{
      const target=(event as unknown as {relatedTarget?:EventTarget|null}).relatedTarget;
      const host=root.current;
      if(!(target instanceof Node)||!(host instanceof Element)||!host.contains(target))focus.set(null);
    }}
    contentContainerStyle={{flexGrow:1,justifyContent:"center",gap:6,padding:8}}>
   {items.map((item,index)=>{
    const selected=item.id===selectedId, disabled=!enabled||!!item.disabled;
    return <Pressable key={item.id} ref={node=>{tabs.current[index]=node;}}
      accessibilityRole="tab" accessibilityLabel={item.label}
      accessibilityState={{selected,disabled}}
      aria-selected={selected}
      disabled={disabled}
      tabIndex={index===stop?0:-1}
      onFocus={()=>focus.set(item.id)}
      {...{onKeyDown:onKeyDown(index)}}
      onPress={event=>{
        // Pressable also sends keyboard releases here. Clicks, including
        // synthesized clicks from assistive technology, still use this path.
        if(event.type!=="keyup")activate(index);
      }}
      style={{minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center",
        flexDirection:expanded?"row":"column",gap:6,paddingHorizontal:12,
        // Selected indicator is a fully rounded pill filled from the theme token.
        borderRadius:9999,backgroundColor:selected?indicator:undefined}}>
       <Text aria-hidden style={{fontSize:20,color:selected?activeColor:foregroundColor}}>{item.glyph||Array.from(item.label.trim())[0]}</Text>
       {expanded?<Text numberOfLines={1} style={{flexShrink:1,color:selected?activeColor:foregroundColor}}>{item.label}</Text>:null}
    </Pressable>;
   })}
  </ScrollView>
 </View>;
}

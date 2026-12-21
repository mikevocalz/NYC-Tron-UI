import { useRef, useLayoutEffect, type ElementRef } from "react";
import { Platform, Pressable, View, useWindowDimensions, type PressableProps } from "react-native";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { NativeActionMenuProps } from "./NativeActionMenu.types.ts";
import { CommandPopover } from "@nyc-tron/ui/components/overlays/CommandPopover";
import { useTriggerAnchor } from "@nyc-tron/ui/components/overlays/useTriggerAnchor";
import { windowRegions } from "@nyc-tron/ui/components/overlays/measure-anchor";
import { findEnabledMenuAction, menuActionsToCommandItems } from "./menu-model.ts";

type MenuKeyEvent = Parameters<NonNullable<PressableProps["onKeyDown"]>>[0];
// RN web and desktop hosts can place key data on the event or nativeEvent.
const keyData=(event:MenuKeyEvent)=>(event.nativeEvent??event) as {
  key:string;shiftKey?:boolean;altKey?:boolean;ctrlKey?:boolean;metaKey?:boolean
};
type MenuState={open:boolean;focus:"first"|"last"};

/**
 * Web, QNX and Marathon: the shared `CommandPopover` from `@nyc-tron/ui`,
 * anchored to the trigger (Expo's MenuView has no working web action
 * callback, and the Qt hosts have no Expo module). The action tree is
 * adapted to `CommandMenuItem`s: groups become named sections, `checked`
 * actions are `menuitemcheckbox` on web, and a disabled group disables its
 * actions. The popover owns the menu keyboard (arrows, Home/End, Tab cycling,
 * Escape) and returns focus to the trigger; ArrowDown or ArrowUp on the
 * trigger opens it on the first or last action. This is a shared control,
 * not a platform-native menu adapter.
 */
export function NativeActionMenu({
  scope="native-actions",trigger,actions,onAction,longPress=false,disabled=false,accessibilityLabel,testID
}:NativeActionMenuProps){
  const local=useRef<StoreApi<MenuState>|null>(null);
  if(!local.current)local.current=createStore<MenuState>(()=>({open:false,focus:"first"}));
  const store=local.current;
  const open=useStore(store,state=>state.open);
  const initialFocus=useStore(store,state=>state.focus);
  const window=useWindowDimensions();
  const {ref:anchorRef,anchor,measured}=useTriggerAnchor(open,scope);
  const triggerRef=useRef<ElementRef<typeof View>|null>(null);
  const wasOpen=useRef(false);
  // RN web restores focus through the popover; the Qt hosts focus the trigger here.
  useLayoutEffect(()=>{
    if(wasOpen.current&&!open&&Platform.OS!=="web")triggerRef.current?.focus?.();
    wasOpen.current=open;
  },[open]);
  const items=menuActionsToCommandItems(actions);
  const canOpen=!disabled&&items.length>0;
  const committed=useRef<{scope:string;disabled:boolean;actions:typeof actions;onAction:typeof onAction}|null>(null);
  useLayoutEffect(()=>{committed.current={scope,disabled,actions,onAction};});
  useLayoutEffect(()=>{store.setState({open:false});},[scope,disabled,store]);
  useLayoutEffect(()=>()=>{committed.current=null;},[]);
  const current=()=>canOpen&&committed.current?.scope===scope?committed.current:null;
  const close=()=>store.setState({open:false});
  const show=(focus:"first"|"last"="first")=>{
    if(!current())return;
    store.setState({open:true,focus});
  };
  const run=(id:string)=>{
    const p=current();if(!p||!store.getState().open||!findEnabledMenuAction(p.actions,id))return;
    close();p.onAction(id);
  };
  return <View testID={testID}>
    <Pressable ref={node=>{triggerRef.current=node;anchorRef.current=node;}}
      testID={testID?`${testID}-trigger`:undefined} style={{minWidth:44,minHeight:44,justifyContent:"center"}} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      aria-expanded={open}
      {...{"aria-haspopup":"menu" as const,onKeyDown:(event:MenuKeyEvent)=>{
        const {key,altKey,ctrlKey,metaKey}=keyData(event);
        if(!canOpen||altKey||ctrlKey||metaKey)return;
        if(key==="ArrowDown"||key==="ArrowUp"){
          event.preventDefault?.();show(key==="ArrowUp"?"last":"first");
        }
      }}}
      accessibilityState={{disabled:!canOpen,expanded:open}}
      disabled={!canOpen}
      // Web keyboard and screen-reader activation only produce a press, so a
      // long-press menu must also open on press or it is unreachable there.
      onPress={()=>show()}
      onLongPress={longPress?()=>show():undefined}>
      {trigger}
    </Pressable>
    {open&&measured&&anchor?<CommandPopover scope={scope} visible accessibilityLabel={accessibilityLabel}
      testID={testID?`${testID}-surface`:undefined} anchor={anchor} usableRegions={windowRegions(window.width,window.height)}
      items={items} initialFocus={initialFocus} onSelect={run} onDismiss={close}/>:null}
  </View>;
}

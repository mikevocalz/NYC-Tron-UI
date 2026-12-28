/*
 * Behaviour adapted from NYC-MON packages/ui/Dialog.tsx (MIT),
 * mikevocalz/nyc-mon commit 5ed8cf8322c685c86dbe03f4ac7b801255d1b907.
 * Copyright (c) 2025 Gursel Cakar, MIT. Notices: THIRD_PARTY_NOTICES.md.
 * Modified for NYC-Tron UI (2026-11): RN Modal centred dialog with Tron
 * tokens, focus trap and restore, Escape and backdrop rules, reduced motion.
 */
import {useId,useLayoutEffect,useRef,useSyncExternalStore,type ComponentRef} from "react";
import {AccessibilityInfo,Modal,Platform,Pressable,ScrollView,Text,View,type ViewProps} from "react-native";
import {overlayStops} from "./overlay-stops.ts";
import {cycleFocusIndex} from "./focus-cycle.ts";
import {closeOnEscapeRelease} from "./escape-key.ts";
import {useRestoreFocus} from "./focus-restore.ts";
import {useReturnFocus} from "./return-focus.ts";
import {TABBABLE_SELECTOR,canDismiss,dialogAnimation,dialogFramePadding,dialogMaxWidth,dialogNaming,
  type DialogDismissReason} from "./dialog-model.ts";
import type {DialogProps} from "./Dialog.types.ts";
import {Button} from "../Button.tsx";
import {joinClasses} from "../styles.ts";
export type {DialogProps,DialogDismissReason,DialogInsets,DialogSize} from "./Dialog.types.ts";

type KeyEvent=Parameters<NonNullable<ViewProps["onKeyDown"]>>[0];

// System reduce-motion setting, read once and kept current for every dialog.
let reduceMotionValue=false,reduceMotionStarted=false;
const reduceMotionListeners=new Set<()=>void>();
function setReduceMotion(value:boolean){
  if(value===reduceMotionValue)return;
  reduceMotionValue=value;
  for(const listener of [...reduceMotionListeners])listener();
}
function subscribeReduceMotion(listener:()=>void){
  reduceMotionListeners.add(listener);
  if(!reduceMotionStarted){
    reduceMotionStarted=true;
    try{
      AccessibilityInfo.isReduceMotionEnabled?.().then(v=>setReduceMotion(!!v),()=>{});
      AccessibilityInfo.addEventListener?.("reduceMotionChanged",v=>setReduceMotion(!!v));
    }catch{/* Hosts without the API keep motion on. */}
  }
  return ()=>{reduceMotionListeners.delete(listener);};
}
const readReduceMotion=()=>reduceMotionValue;

/**
 * Modal dialog on an RN `Modal`, which portals above the app on every
 * platform. Controlled: the app owns `open` and receives `onOpenChange(false)`.
 *
 * - A visible title is a heading. A titleless dialog has an explicit accessible name.
 * - Web: role="dialog" (or "alertdialog") with aria-modal, labelled by the
 *   title and described by the description. Focus moves into the dialog on
 *   open, Tab and Shift+Tab stay inside it, Escape closes when `dismissible`,
 *   and focus returns to the opener on close.
 * - iOS: `accessibilityViewIsModal` keeps VoiceOver inside the panel, the
 *   escape gesture closes when `dismissible`, and VoiceOver focus starts on
 *   the title or name anchor. Android: the back button closes when `dismissible`, and is
 *   ignored otherwise.
 * - Opens with a fade on native kit hosts, or instantly when reduce motion
 *   is on and always on web (see `dialogAnimation`).
 *
 * This is the web fork and the kit fallback used by `Dialog.native.tsx` on
 * hosts without Expo UI.
 */
export function Dialog({
  ref,open,onOpenChange,title,accessibilityLabel,showCloseButton=false,closeButtonLabel="Close",description,children,footer,
  dismissible=true,closeOnBackdrop,busy=false,
  size="md",initialFocusRef,returnFocusRef,onDismiss,safeAreaInsets,reduceMotion,backdropLabel="Close dialog",role="dialog",testID,
  className,overlayClassName,contentClassName,titleClassName,descriptionClassName,bodyClassName,footerClassName,
  unstyled=false,colorScheme:_colorScheme,
}:DialogProps){
  const name=dialogNaming(title,accessibilityLabel,open);
  const maxWidth=dialogMaxWidth(size);
  const frame=dialogFramePadding(safeAreaInsets);
  const systemReduce=useSyncExternalStore(subscribeReduceMotion,readReduceMotion,readReduceMotion);
  const animationType=dialogAnimation(Platform.OS,reduceMotion??systemReduce);
  const styled=!unstyled;
  const id=useId();
  const titleId=`${id}-title`,descriptionId=`${id}-description`;
  const panel=useRef<ComponentRef<typeof View>|null>(null);
  const heading=useRef<ComponentRef<typeof Text>|null>(null);
  const fallbackAnchor=useRef<ComponentRef<typeof View>|null>(null);
  const modal=useRef<ComponentRef<typeof Modal>|null>(null);
  const focusFrame=useRef<number|null>(null);
  const focusWatch=useRef<(()=>void)|null>(null);
  const activateObserver=useRef<MutationObserver|null>(null);
  useRestoreFocus(open);
  useReturnFocus(open,returnFocusRef);
  useLayoutEffect(()=>()=>{
    activateObserver.current?.disconnect();
    activateObserver.current=null;
    if(focusFrame.current!==null){
      cancelAnimationFrame(focusFrame.current);
      focusFrame.current=null;
    }
    focusWatch.current?.();
  },[open]);

  const latest=useRef({open,dismissible,closeOnBackdrop,busy,onOpenChange,onDismiss});
  useLayoutEffect(()=>{latest.current={open,dismissible,closeOnBackdrop,busy,onOpenChange,onDismiss};});
  const request=(reason:DialogDismissReason)=>{
    const now=latest.current;
    if(!now.open)return;
    if(!canDismiss(reason,{dismissible:now.dismissible,closeOnBackdrop:now.closeOnBackdrop,busy:now.busy}))return;
    now.onDismiss?.(reason);
    now.onOpenChange(false);
  };
  const onRequestClose=()=>request(Platform.OS==="web"?"escape":"back");
  const backdropCloses=canDismiss("backdrop",{dismissible,closeOnBackdrop,busy});

  const node=()=>panel.current as unknown as HTMLElement|null;
  const stops=()=>overlayStops(node(),TABBABLE_SELECTOR);
  const focusInitial=()=>{
    if(!latest.current.open)return;
    if(Platform.OS!=="web"){
      const preferred=initialFocusRef?.current;
      if(preferred?.focus){preferred.focus();return;}
      // Native fallback focuses the heading or the separate name anchor.
      const target=heading.current??fallbackAnchor.current;
      if(target)try{AccessibilityInfo.sendAccessibilityEvent(target,"focus");}catch{/* not supported on this host */}
      return;
    }
    const enqueueFocus=()=>{
      if(focusFrame.current!==null)cancelAnimationFrame(focusFrame.current);
      focusWatch.current?.();
      // RN Web switches the modal role before the outgoing focus trap's
      // passive cleanup. Back off on redirects so a high refresh rate cannot
      // exhaust recovery before React has had a chance to release the trap.
      const delays=[16,32,64,128];
      let retryAt=0,attempt=0;
      // A focus change that this request did not make (a click, Tab) means
      // the user has moved; a redirect inside its own focus() call does not.
      // React Native Web 0.22's trap reads an outgoing trap's redirect as a
      // wrap and moves to the panel's last control, the destructive one in a
      // confirmation, so a redirect is retried rather than taken as landed.
      let focusing=false,moved=false;
      const doc=(globalThis as {document?:Document}).document;
      const onFocusIn=()=>{if(!focusing)moved=true;};
      doc?.addEventListener("focusin",onFocusIn,true);
      const finish=()=>{
        doc?.removeEventListener("focusin",onFocusIn,true);
        if(focusWatch.current===finish)focusWatch.current=null;
      };
      focusWatch.current=finish;
      const focusPanel=(now:number)=>{
        focusFrame.current=null;
        const root=node();
        if(!root||!latest.current.open){finish();return;}
        if(host?.getAttribute&&host.getAttribute("role")!=="dialog"){finish();return;}
        const active=root.ownerDocument.activeElement;
        // Focus the user moved into the panel meanwhile stays where it is.
        if(moved&&active!==root&&root.contains(active)){finish();return;}
        if(now<retryAt){
          focusFrame.current=requestAnimationFrame(focusPanel);
          return;
        }
        const preferred=initialFocusRef?.current;
        const target=preferred&&typeof preferred.focus==="function"?preferred:stops()[0]??root;
        focusing=true;
        try{target.focus?.();}finally{focusing=false;}
        const focused=root.ownerDocument.activeElement;
        const delay=focused===target||focused&&(target as {contains?:(node:Node)=>boolean}).contains?.(focused)
          ?undefined:delays[attempt++];
        if(delay===undefined){finish();return;}
        retryAt=now+delay;
        focusFrame.current=requestAnimationFrame(focusPanel);
      };
      focusFrame.current=requestAnimationFrame(focusPanel);
    };
    // RN Web runs onShow before switching its active modal. The previous
    // modal still intercepts focus until the new wrapper gets its dialog role.
    const host=modal.current as unknown as Element|null;
    if(typeof host?.getAttribute!=="function"||host.getAttribute("role")==="dialog"||typeof MutationObserver==="undefined"){
      enqueueFocus();
      return;
    }
    activateObserver.current?.disconnect();
    const observer=new MutationObserver(()=>{
      if(host.getAttribute("role")!=="dialog")return;
      observer.disconnect();
      activateObserver.current=null;
      enqueueFocus();
    });
    activateObserver.current=observer;
    observer.observe(host,{attributes:true,attributeFilter:["role"]});
  };
  const onKeyDown=(event:KeyEvent)=>{
    if(!latest.current.open)return;
    const data=(event.nativeEvent??event) as unknown as {key:string;shiftKey?:boolean;repeat?:boolean};
    if(Platform.OS!=="web"){
      if(data.key==="Escape"){
        event.preventDefault?.();event.stopPropagation?.();
        request("escape");
      }
      return;
    }
    const root=node();
    // React events bubble from a portal through its JSX ancestors, not its
    // DOM ancestors. Do not trap keys from a child dialog in this panel.
    if(!root?.contains(event.target as unknown as Node))return;
    if(data.key==="Escape"){
      // The focused dialog closes on the release; the Modal under it stays open.
      closeOnEscapeRelease(event,data,()=>request("escape"));
      return;
    }
    if(data.key!=="Tab")return;
    event.preventDefault?.();event.stopPropagation?.();
    const list=stops();
    if(!list.length){root.focus?.();return;}
    const active=(globalThis as {document?:{activeElement:unknown}}).document?.activeElement;
    const next=cycleFocusIndex(list.length,list.findIndex(element=>element===active),!!data.shiftKey);
    list[next]?.focus();
  };
  const setPanel=(value:ComponentRef<typeof View>|null)=>{
    panel.current=value;
    if(typeof ref==="function")ref(value);
    else if(ref)(ref as {current:ComponentRef<typeof View>|null}).current=value;
  };

  return (
    <Modal ref={modal} transparent visible={open} animationType={animationType} onShow={focusInitial}
      // Web: Escape. Android: the back button. Ignored unless dismissible.
      onRequestClose={onRequestClose}>
      <View style={{flex:1}}>
        {/* The frame comes first in the tree so a focus trap that picks the
            first focusable element lands in the panel, not on the backdrop.
            zIndex keeps it drawn above the backdrop that follows. */}
        <View testID={testID} style={[{flex:1,alignItems:"center",justifyContent:"center",zIndex:1,pointerEvents:"box-none"},frame]}
          {...{className:joinClasses(className)}}>
          <View ref={setPanel} role={role} aria-modal aria-labelledby={name.heading&&!name.label?titleId:undefined}
            accessibilityLabel={name.label}
            {...{"aria-describedby":description?descriptionId:undefined,"aria-busy":busy||undefined,tabIndex:-1}}
            accessibilityViewIsModal accessibilityState={{busy}}
            onAccessibilityEscape={()=>request("escape")}
            focusable onKeyDown={onKeyDown}
            style={{width:"100%",maxWidth,maxHeight:"100%",overflow:"hidden"}}
            {...{className:joinClasses(styled&&"rounded-card border border-border bg-surface-raised",contentClassName)}}>
            {Platform.OS!=="web"&&!name.heading&&name.label?<View ref={fallbackAnchor} accessible
              collapsable={false} accessibilityRole="header" accessibilityLabel={name.label}
              style={{position:"absolute",top:0,start:0,width:1,height:1}}/>:null}
            {name.heading||description||showCloseButton?(
              <View {...{className:joinClasses(styled&&"gap-2 px-6 pt-6",styled&&!children&&!footer&&"pb-6")}}>
                {name.heading||showCloseButton?(
                  <View {...{className:joinClasses("flex-row flex-wrap items-center justify-end",styled&&"gap-2")}}>
                    {name.heading?<Text ref={heading} nativeID={titleId} accessibilityRole="header" role="heading" aria-level={2}
                      accessibilityLabel={Platform.OS!=="web"?name.label:undefined}
                      {...{className:joinClasses("grow shrink basis-0",styled&&"text-lg font-semibold leading-6 text-text",titleClassName)}}>{name.heading}</Text>:null}
                    {showCloseButton?<Button title={closeButtonLabel} variant="secondary" targetSize={44}
                      unstyled={unstyled} disabled={busy} onPress={()=>request("action")}/>:null}
                  </View>
                ):null}
                {description?<Text nativeID={descriptionId}
                  {...{className:joinClasses(styled&&"text-sm leading-5 text-text-muted",descriptionClassName)}}>{description}</Text>:null}
              </View>
            ):null}
            {children?(
              <ScrollView style={{flexGrow:0,flexShrink:1}} keyboardShouldPersistTaps="handled"
                {...{contentContainerClassName:joinClasses(styled&&"px-6 pt-4",styled&&!footer&&"pb-6",bodyClassName)}}>
                {children}
              </ScrollView>
            ):null}
            {footer?(
              <View {...{className:joinClasses("flex-row flex-wrap items-center justify-end",styled&&"gap-3 px-6 pb-6 pt-6",footerClassName)}}>
                {footer}
              </View>
            ):null}
          </View>
        </View>
        <Pressable onPress={backdropCloses?()=>request("backdrop"):undefined}
          disabled={!backdropCloses} focusable={false}
          accessibilityRole={backdropCloses?"button":undefined}
          accessibilityLabel={backdropCloses?backdropLabel:undefined}
          accessible={backdropCloses}
          importantForAccessibility={backdropCloses?"auto":"no-hide-descendants"}
          aria-hidden={!backdropCloses||undefined}
          style={{position:"absolute",top:0,right:0,bottom:0,left:0,opacity:0.8}}
          {...{className:joinClasses(styled&&"bg-surface-sunken",overlayClassName)}}/>
      </View>
    </Modal>
  );
}

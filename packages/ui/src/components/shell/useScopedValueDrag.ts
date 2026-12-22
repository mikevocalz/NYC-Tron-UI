import {useLayoutEffect,useRef,type ComponentRef,type RefObject} from "react";
import {I18nManager,type View} from "react-native";
import {createStore,type StoreApi} from "zustand/vanilla";
import {createDragController,type DragController} from "../gestures/drag-controller.ts";
import type {DragPoint} from "../gestures/drag-transport.ts";
import {nodeIsRTL,shellKey} from "./shell-keys.ts";
import {sliderKeyAction,type SliderKeyAction} from "./slider-model.ts";

/** What every scoped value control mirrors into its `latest` ref after each render. */
export interface ScopedValueLatest {
  /** The control's input boundary: a change cancels any unfinished drag. */
  readonly boundary:string;
  readonly disabled:boolean;
}

/** Turns a window frame into the geometry a drag needs, or undefined for an unusable frame. */
export interface ScopedGeometry<G> {
  read(x:number,y:number,width:number,height:number):G|undefined;
  /** A drag in progress is cancelled when the geometry moves under it. */
  same(a:G,b:G):boolean;
  /** Runs after every measurement, usable or not. */
  measured?():void;
}

/**
 * The control's half of a drag. `move` only runs while the drag still belongs
 * to the current boundary; `commit` and `cancel` say whether it did.
 */
export interface ScopedDragCallbacks {
  start():void;
  move(point:DragPoint):void;
  commit(valid:boolean):void;
  cancel(valid:boolean):void;
}

/** Options for {@linkcode useScopedValueDrag}. */
export interface ScopedValueDragOptions<L extends object,V extends ScopedValueLatest,G> {
  boundary:string;
  disabled:boolean;
  /** This render's values; read through `latest` by gesture callbacks. */
  values:V;
  /** Initial state of the per-instance store. Read once. */
  initial:()=>L;
  geometry:ScopedGeometry<G>;
  /** Read once, on first render; reach later values through `latest`. */
  drag:ScopedDragCallbacks;
}

/** What {@linkcode useScopedValueDrag} hands back to the control. */
export interface ScopedValueDrag<L extends object,V extends ScopedValueLatest,G> {
  store:StoreApi<L>;
  /** The last committed render's values. */
  latest:RefObject<V>;
  /** Ref for the view whose window frame the drag maps from. */
  target:RefObject<ComponentRef<typeof View>|null>;
  /** The last usable measurement, if any. */
  geometry:RefObject<G|undefined>;
  allowed():boolean;
  drag:DragController;
  measure():void;
  keyDown(apply:(action:SliderKeyAction)=>void,options:{flipInRTL:boolean}):(event:unknown)=>void;
}

/**
 * Internal scaffold shared by SliderField, RangeSlider and RotaryKnob: the
 * mounted and gesture-scope refs, a per-instance store, the input boundary
 * checks, window measurement of the drag target, the drag controller and the
 * slider key handling. A drag started under one boundary never commits under
 * another, and unmounting or changing the boundary cancels it.
 */
export function useScopedValueDrag<L extends object,V extends ScopedValueLatest,G>({
  boundary,disabled,values,initial,geometry:geo,drag:callbacks,
}:ScopedValueDragOptions<L,V,G>):ScopedValueDrag<L,V,G>{
  const mounted=useRef(false),gestureScope=useRef<string|null>(null);
  const local=useRef<StoreApi<L>|null>(null);
  if(!local.current)local.current=createStore<L>(initial);
  const store=local.current;
  const target=useRef<ComponentRef<typeof View>>(null);
  const geometry=useRef<G|undefined>(undefined);
  const latest=useRef(values);
  useLayoutEffect(()=>{latest.current=values;});
  /** True while this render's boundary is still the control's live input scope. */
  const allowed=()=>mounted.current&&!disabled&&latest.current.boundary===boundary;
  const validDrag=()=>mounted.current&&!latest.current.disabled&&gestureScope.current===latest.current.boundary;
  const controller=useRef<DragController|null>(null);
  const measure=():void=>target.current?.measureInWindow?.((x,y,width,height)=>{
    if(mounted.current&&latest.current.boundary===boundary){
      const next=geo.read(x,y,width,height);
      if(next!==undefined){
        const before=geometry.current;
        if(before!==undefined&&!geo.same(before,next))controller.current?.cancel();
        geometry.current=next;
      }
    }
    geo.measured?.();
  });
  if(!controller.current)controller.current=createDragController({
    disabled:()=>!mounted.current||!!latest.current.disabled,
    start:()=>{gestureScope.current=latest.current.boundary;callbacks.start();},
    move:point=>{if(validDrag())callbacks.move(point);},
    commit:()=>{const valid=validDrag();gestureScope.current=null;callbacks.commit(valid);},
    cancel:()=>{const valid=validDrag();gestureScope.current=null;callbacks.cancel(valid);},
  });
  const drag=controller.current;
  useLayoutEffect(()=>{mounted.current=true;return()=>{mounted.current=false;gestureScope.current=null;drag.cancel();};},[drag]);
  useLayoutEffect(()=>{drag.cancel();measure();},[boundary,drag]);

  /**
   * Slider keys for one focusable part: Escape cancels a drag, Ctrl/Cmd
   * chords pass through, arrows (Shift ten, Alt a tenth), PageUp/PageDown and
   * Home/End become a {@linkcode SliderKeyAction}. Horizontal arrows flip in
   * right-to-left layouts only when `flipInRTL` is set.
   */
  const keyDown=(apply:(action:SliderKeyAction)=>void,{flipInRTL}:{flipInRTL:boolean})=>(event:unknown)=>{
    if(!allowed())return;
    const k=shellKey(event);
    if(k.key==="Escape"){drag.cancel();return;}
    if(k.ctrlKey||k.metaKey)return;
    const action=sliderKeyAction(k.key,flipInRTL
      ?{rtl:nodeIsRTL(k.target)||I18nManager.isRTL,shift:k.shiftKey,alt:k.altKey}
      :{shift:k.shiftKey,alt:k.altKey});
    if(!action)return;
    k.preventDefault();
    apply(action);
  };
  return {store,latest,target,geometry,allowed,drag,measure,keyDown};
}

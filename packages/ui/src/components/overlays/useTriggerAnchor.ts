import {useLayoutEffect,useRef,type ComponentRef,type RefObject} from "react";
import {useWindowDimensions,type View} from "react-native";
import {createStore,type StoreApi} from "zustand/vanilla";
import {useStore} from "zustand";
import {measureAnchor} from "./measure-anchor.ts";
import type {Rect2D} from "./popover-position.ts";

/** What {@linkcode useTriggerAnchor} returns: the ref to put on the trigger wrapper and its last measured frame. */
export interface TriggerAnchor{
  readonly ref:RefObject<ComponentRef<typeof View>|null>;
  /** Window-space frame from the last measurement; `undefined` until the first open has been measured. */
  readonly anchor:Rect2D|undefined;
  /**
   * `true` once `anchor` was measured for the current open. It turns `false`
   * on close while `anchor` keeps its value, so a closing surface can stay
   * mounted long enough to return focus, and a reopen never shows the old frame.
   */
  readonly measured:boolean;
}
type AnchorState={anchor:Rect2D|undefined;measured:boolean};

/**
 * The trigger's frame read in place, for RN web where the ref is a DOM
 * element. RN web's `measureInWindow` reads the same rect but answers from a
 * timer, which leaves the popover unmounted and focus on the trigger for a
 * moment after open: a key typed in that gap reaches the trigger instead of
 * the menu. Hosts without a DOM return `undefined` and measure asynchronously.
 */
function domFrame(node:unknown):Rect2D|undefined{
  const element=node as {nodeType?:number;getBoundingClientRect?:()=>{left:number;top:number;width:number;height:number}}|null;
  if(!element||element.nodeType!==1||typeof element.getBoundingClientRect!=="function")return undefined;
  const {left,top,width,height}=element.getBoundingClientRect();
  return [left,top,width,height].every(Number.isFinite)&&width>=0&&height>=0?{x:left,y:top,width,height}:undefined;
}

/**
 * Measures the trigger each time a popover opens, so trigger-based popovers
 * never ask the app for a rect. A moved or resized trigger is measured again
 * on the next open.
 */
export function useTriggerAnchor(open:boolean,scope?:string,layoutRevision?:string):TriggerAnchor{
  const window=useWindowDimensions();
  const ref=useRef<ComponentRef<typeof View>|null>(null);
  const local=useRef<StoreApi<AnchorState>|null>(null);
  if(!local.current)local.current=createStore<AnchorState>(()=>({anchor:undefined,measured:false}));
  const store=local.current;
  const anchor=useStore(store,s=>s.anchor);
  const measured=useStore(store,s=>s.measured);
  const session=useRef<{open:boolean;scope:string|undefined}>({open:false,scope});
  useLayoutEffect(()=>{
    const fresh=!session.current.open||session.current.scope!==scope;session.current={open,scope};
    if(!open){store.setState({measured:false});return;}
    // Set inside the layout effect, so the popover mounts and takes focus in the task that opened it.
    const now=domFrame(ref.current);
    if(now){store.setState({anchor:now,measured:true});return;}
    if(fresh)store.setState({measured:false});
    let live=true;
    void measureAnchor(ref.current).then(next=>{
      if(live&&next)store.setState({anchor:next,measured:true});
    });
    return ()=>{live=false;};
  },[open,scope,window.width,window.height,layoutRevision,store]);
  return {ref,anchor,measured};
}

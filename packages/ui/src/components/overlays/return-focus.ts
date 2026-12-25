import {useLayoutEffect,useRef,type RefObject} from "react";
import {Platform} from "react-native";
import {focusForScreenReader} from "../shell/screen-reader-focus.ts";

/** The control an overlay hands focus back to when it closes. */
export type ReturnFocusTarget=RefObject<{focus?:()=>void}|null>;

/**
 * Moves keyboard focus and the screen reader back to `target`. Returns false
 * when nothing is mounted there. Call it after the overlay has closed.
 */
export function returnFocusTo(target:ReturnFocusTarget|undefined):boolean{
  const node=target?.current;
  if(!node)return false;
  node.focus?.();
  // focus() moves keyboard focus on hosts that implement it; the screen
  // reader cursor needs its own event off the web.
  if(Platform.OS!=="web")focusForScreenReader(node);
  return true;
}

/**
 * Hands focus back to `target` when `open` goes from true to false, or when
 * the overlay unmounts while open. Off the web only: the web fork already
 * restores the element that was focused before it opened (`useRestoreFocus`),
 * and QNX, Marathon and other non-DOM hosts have no such element to read.
 */
export function useReturnFocus(open:boolean,target:ReturnFocusTarget|undefined){
  const wasOpen=useRef(false);
  const latest=useRef(target);
  useLayoutEffect(()=>{latest.current=target;});
  useLayoutEffect(()=>{
    if(Platform.OS==="web")return;
    if(wasOpen.current&&!open)returnFocusTo(latest.current);
    wasOpen.current=open;
  },[open]);
  useLayoutEffect(()=>()=>{
    if(Platform.OS!=="web"&&wasOpen.current)returnFocusTo(latest.current);
  },[]);
}

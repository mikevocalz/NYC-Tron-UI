import type {ComponentType,ReactElement} from "react";

/** A point in page (web) or absolute window (native) coordinates. */
export interface DragPoint { x:number; y:number; }
/** Absolute coordinates supplied by an RNGH touch event. */
export interface AbsoluteTouchPoint { absoluteX:number; absoluteY:number; }
/** Keep the original DOWN position when a recognizer activates after movement. */
export function dragPointFromTouch(touch:AbsoluteTouchPoint|undefined,fallback:DragPoint):DragPoint {
  return touch ? {x:touch.absoluteX,y:touch.absoluteY} : fallback;
}
/** Props every drag transport receives. A transport recognises one-pointer drags on its single child. */
export interface DragTransportProps {
  children:ReactElement; disabled?:boolean;
  onBegin:(point:DragPoint)=>void;
  onMove:(point:DragPoint,touches:number)=>void;
  onRelease:(point:DragPoint)=>void;
  onCancel:()=>void;
}
export type DragTransport=ComponentType<DragTransportProps>;
/** Keyboard event shape shared by React Native Web and native. */
export interface KeyEventLike { readonly key?:string; readonly nativeEvent?:{readonly key?:string}; }
export function keyboardKey(event:KeyEventLike):string|undefined { return event.key ?? event.nativeEvent?.key; }

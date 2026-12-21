import type {MeasurableView} from "./measure-anchor.ts";
import type {Rect2D} from "./popover-position.ts";

/** The node when it can measure itself in window coordinates, otherwise undefined. */
export function measurableView(node:unknown):Required<MeasurableView>|undefined{
  const view=node as MeasurableView|null|undefined;
  return view&&typeof view.measureInWindow==="function"?view as Required<MeasurableView>:undefined;
}

/**
 * Internal: asks `view` for its window frame and calls `onFrame` from inside
 * the host's measure callback, only for a usable frame. A usable frame is
 * finite and not negative; with `nonEmpty` it must also be wider and taller
 * than zero (a trigger that has not laid out yet). Callers that need a
 * Promise use {@linkcode measureAnchor}.
 */
export function measureWindowFrame(
  view:Required<MeasurableView>,onFrame:(frame:Rect2D|undefined)=>void,{nonEmpty=false}:{nonEmpty?:boolean}={},
):void{
  view.measureInWindow((x,y,width,height)=>{
    const ok=[x,y,width,height].every(Number.isFinite)&&(nonEmpty?width>0&&height>0:width>=0&&height>=0);
    onFrame(ok?{x,y,width,height}:undefined);
  });
}

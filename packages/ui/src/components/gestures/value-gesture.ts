import {createGestureLifecycle} from "./gesture-lifecycle.ts";

/** Callbacks for {@linkcode createValueGesture}. */
export interface ValueGestureCallbacks<T> {
  /** Read on every transition, so a control disabled mid-drag cancels. */
  disabled():boolean;
  equals(a:T,b:T):boolean;
  /** Visual preview during a drag, and the restored start value on cancel. */
  preview(value:T):void;
  /** Called at most once per gesture, on release, and only when the value changed. */
  commit(value:T):void;
}
/** Handle returned by {@linkcode createValueGesture}. */
export interface ValueGesture<T> {
  readonly active:boolean;
  begin(start:T):void;
  /** Previews `next`; ignored when no gesture is active. */
  update(next:T):void;
  release():void;
  /** Restores the start value through `preview`; never commits. */
  cancel():void;
}
/**
 * One value-editing gesture: begin, any number of previews, then a single commit
 * on release or a restore on cancel. Shared by the color tracks and wheels and
 * the timeline edit handles so each engine sees one commit per gesture end.
 */
export function createValueGesture<T>(callbacks:ValueGestureCallbacks<T>):ValueGesture<T>{
  let session:{start:T;current:T}|undefined;
  const end=()=>{const ended=session!;session=undefined;return ended;};
  const lifecycle=createGestureLifecycle<T,[start:T]>({
    disabled:()=>callbacks.disabled(),
    start:start=>{session={start,current:start};},
    move:next=>{
      if(callbacks.equals(next,session!.current))return;
      session!.current=next;
      callbacks.preview(next);
    },
    commit:()=>{
      const {start,current}=end();
      if(!callbacks.equals(start,current))callbacks.commit(current);
    },
    // Cancel, and a release after the control became disabled, restore the start value.
    cancel:()=>callbacks.preview(end().start),
  });
  return {
    get active(){return lifecycle.active;},
    begin(start){lifecycle.begin(start);},
    update(next){lifecycle.move(next);},
    release(){lifecycle.release();},
    cancel:lifecycle.cancel,
  };
}

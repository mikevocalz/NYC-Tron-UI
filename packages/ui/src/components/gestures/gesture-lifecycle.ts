/**
 * Internal state machine behind {@linkcode createDragController} and
 * {@linkcode createValueGesture}: at most one active gesture, moves only while
 * active, a release that ends it exactly once (committing, or cancelling when
 * the control became disabled), and a cancel that is a no-op when idle.
 * Not a public subpath; the two exported controllers are thin views over it.
 */
export interface GestureLifecycleCallbacks<P,A extends unknown[]=[]> {
  /** Read on every transition so a control that becomes disabled mid-gesture cancels. */
  disabled():boolean;
  /** Receives exactly the arguments given to `begin`. */
  start(...args:A):void;
  move(input:P):void;
  commit():void;
  cancel():void;
}

export interface GestureLifecycle<P,A extends unknown[]=[]> {
  /** True from a successful begin until release or cancel. False while a callback runs for the end. */
  readonly active:boolean;
  begin(...args:A):void;
  move(input:P):void;
  release():void;
  cancel():void;
}

export function createGestureLifecycle<P,A extends unknown[]=[]>(callbacks:GestureLifecycleCallbacks<P,A>):GestureLifecycle<P,A>{
  let active=false;
  const cancel=()=>{
    if(!active)return;
    active=false;
    callbacks.cancel();
  };
  return {
    get active(){return active;},
    begin(...args){
      cancel();
      if(callbacks.disabled())return;
      active=true;
      callbacks.start(...args);
    },
    move(input){
      if(!active)return;
      if(callbacks.disabled())cancel();
      else callbacks.move(input);
    },
    release(){
      if(!active)return;
      active=false;
      if(callbacks.disabled())callbacks.cancel();
      else callbacks.commit();
    },
    cancel,
  };
}

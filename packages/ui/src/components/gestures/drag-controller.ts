import type {DragPoint} from "./drag-transport.ts";
import {createGestureLifecycle} from "./gesture-lifecycle.ts";

/** Callbacks for {@linkcode createDragController}. */
export interface DragControllerCallbacks {
  /** Read on every transition so a control that becomes disabled mid-drag cancels. */
  disabled:()=>boolean;
  start:()=>void;
  move:(point:DragPoint)=>void;
  commit:()=>void;
  cancel:()=>void;
}
/** Handle returned by {@linkcode createDragController}. */
export interface DragController {
  begin():void;
  move(point:DragPoint):void;
  /** Commits at most once per begin; a second release is ignored. */
  release():void;
  /** No-op when no drag is active. */
  cancel():void;
}
/**
 * Gesture lifecycle shared by drag handles: moves are previews, a release commits
 * exactly once, and cancellation or becoming disabled never commits.
 */
export function createDragController(callbacks:DragControllerCallbacks):DragController {
  const lifecycle=createGestureLifecycle<DragPoint>(callbacks);
  return {
    begin(){lifecycle.begin();},
    move(point){lifecycle.move(point);},
    release(){lifecycle.release();},
    cancel:lifecycle.cancel,
  };
}

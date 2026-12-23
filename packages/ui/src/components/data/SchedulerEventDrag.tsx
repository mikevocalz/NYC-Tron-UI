import type {ReactElement} from "react";

export interface SchedulerEventDragProps {
  children:ReactElement;
  top:number;
  height:number;
  left:number;
  width:number;
  snapX:number;
  snapY:number;
  enabled?:boolean;
  horizontalEnabled?:boolean;
  onCommit:(deltaX:number,deltaY:number)=>void;
}

/** Platform-selected gesture wrapper for schedule events and resize handles. */
export {SchedulerEventDrag} from "./SchedulerEventDrag.web.tsx";

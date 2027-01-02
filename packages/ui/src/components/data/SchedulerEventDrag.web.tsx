import {useMemo,useRef} from "react";
import {Animated,PanResponder} from "react-native";
import type {SchedulerEventDragProps} from "./SchedulerEventDrag.types.ts";

/** Web mouse, touch and pen drag. The event card supplies keyboard alternatives. */
export function SchedulerEventDrag(props:SchedulerEventDragProps){
  const offset=useRef(new Animated.ValueXY()).current;
  const latest=useRef(props);
  latest.current=props;
  const responder=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>false,
    onMoveShouldSetPanResponder:(_,gesture)=>Boolean(latest.current.enabled)&&
      (Math.abs(gesture.dy)>5||(Boolean(latest.current.horizontalEnabled)&&Math.abs(gesture.dx)>5)),
    onPanResponderTerminationRequest:()=>true,
    onPanResponderGrant:()=>offset.setValue({x:0,y:0}),
    onPanResponderMove:(_,gesture)=>offset.setValue({x:latest.current.horizontalEnabled?gesture.dx:0,y:gesture.dy}),
    onPanResponderRelease:(_,gesture)=>{
      const current=latest.current;
      const dx=current.horizontalEnabled?(current.snapX>0?Math.round(gesture.dx/current.snapX)*current.snapX:gesture.dx):0;
      const dy=current.snapY>0?Math.round(gesture.dy/current.snapY)*current.snapY:gesture.dy;
      if(current.enabled&&(dx!==0||dy!==0))current.onCommit(dx,dy);
      offset.setValue({x:0,y:0});
    },
    onPanResponderTerminate:()=>offset.setValue({x:0,y:0}),
  }),[]);
  return <Animated.View {...responder.panHandlers}
    style={[{position:"absolute",top:props.top,height:props.height,left:props.left,width:props.width},{transform:offset.getTranslateTransform()}]}>
    {props.children}
  </Animated.View>;
}

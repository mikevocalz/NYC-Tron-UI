import {useMemo} from "react";
import {Gesture,GestureDetector} from "react-native-gesture-handler";
import Animated,{useAnimatedStyle,useSharedValue,withSpring} from "react-native-reanimated";
import {scheduleOnRN} from "react-native-worklets";
import type {SchedulerEventDragProps} from "./SchedulerEventDrag.types.ts";

/** Native drag stays on the UI thread and commits once after release. */
export function SchedulerEventDrag({children,top,height,left,width,onCommit,snapX,snapY,enabled=true,horizontalEnabled=false}:SchedulerEventDragProps){
  const offsetX=useSharedValue(0),offsetY=useSharedValue(0);
  const pan=useMemo(()=>{
    let gesture=Gesture.Pan().enabled(enabled).activeOffsetY([-8,8]).maxPointers(1);
    if(horizontalEnabled)gesture=gesture.activeOffsetX([-8,8]);
    return gesture
      .onUpdate(event=>{offsetX.value=horizontalEnabled?event.translationX:0;offsetY.value=event.translationY;})
      .onEnd(()=>{
        const x=horizontalEnabled?(snapX>0?Math.round(offsetX.value/snapX)*snapX:offsetX.value):0;
        const y=snapY>0?Math.round(offsetY.value/snapY)*snapY:offsetY.value;
        if(x!==0||y!==0)scheduleOnRN(onCommit,x,y);
        offsetX.value=withSpring(0,{damping:30,stiffness:220});
        offsetY.value=withSpring(0,{damping:30,stiffness:220});
      })
      .onFinalize((_event,success)=>{if(!success){offsetX.value=withSpring(0);offsetY.value=withSpring(0);}});
  },[enabled,horizontalEnabled,onCommit,snapX,snapY,offsetX,offsetY]);
  const animated=useAnimatedStyle(()=>({transform:[{translateX:offsetX.value},{translateY:offsetY.value}]}));
  const base=useMemo(()=>({position:"absolute" as const,top,height,left,width}),[top,height,left,width]);
  return <GestureDetector gesture={pan}><Animated.View style={[base,animated]}>{children}</Animated.View></GestureDetector>;
}

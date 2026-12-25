import {useRef} from "react";
import {Platform,Pressable,Text,View,type ViewProps} from "react-native";
import {useStore} from "zustand";
import {assertRange,formatStepValue,stepDecimalPlaces,type RangeConfig} from "./precision.ts";
import type {DragPoint,DragTransport} from "../gestures/drag-transport.ts";
import {PanResponderDrag} from "../gestures/PanResponderDrag.tsx";
import {joinClasses} from "../styles.ts";
import {angleAround,applySliderKey,knobAngle,valueFromAngle,valueFromDrag} from "./slider-model.ts";
import {useScopedValueDrag} from "./useScopedValueDrag.ts";
import {UnitInput} from "./UnitInput.tsx";
import type {UnitContext} from "./unit-expression.ts";

/**
 * How pointer travel maps to a {@linkcode RotaryKnob} value. `relative`:
 * dragging up raises it (touch and mouse). `circular`: the value follows the
 * pointer's angle around the knob (stylus and pen).
 */
export type KnobInput="relative"|"circular";

/** Props for {@linkcode RotaryKnob}. */
export interface RotaryKnobProps extends Omit<ViewProps,"children">,RangeConfig {
  /** Document/parameter identity and host revision invalidate unfinished input. */
  scope?:string;revision?:string|number;
  label:string;
  value:number;
  onPreview?:(value:number)=>void;
  /** Exactly once per drag, key press, typed entry, screen-reader action or reset. */
  onCommit:(value:number)=>void;
  /** Pointer mapping. Apps that detect a stylus pass `circular` for it. @default "relative" */
  input?:KnobInput;
  /** Shows a Reset button whenever the value differs from it. */
  defaultValue?:number;
  unit?:string;
  context?:UnitContext;
  /** Knob diameter in points; the touch target never drops below 44. @default 72 */
  size?:number;
  disabled?:boolean;
  /** Hide the visible label, e.g. inside a {@linkcode PropertyRow} that already shows it. It stays the accessible name. @default false */
  hideLabel?:boolean;
  transport?:DragTransport;
  className?:string;
  unstyled?:boolean;
}

type Local={preview:number|undefined;fine:boolean;focused:boolean};
const FINE_HOLD_PX=28;

/**
 * Controlled rotary control with exact entry. Touch and mouse drag up to
 * raise the value; moving more than 28pt sideways from the start switches to
 * fine adjustment. In `circular` mode (the stylus path) the
 * value follows the pen's angle and holds at an end across the bottom gap.
 * Arrows, PageUp/PageDown and Home/End adjust from the keyboard, Escape
 * cancels a drag, screen readers use increment and decrement, and the typed
 * field accepts unit arithmetic.
 */
export function RotaryKnob({
  scope="RotaryKnob",revision=0,label,value,min,max,step,detents,onPreview,onCommit,input="relative",defaultValue,unit,context,size=72,disabled=false,hideLabel=false,
  transport:Transport=PanResponderDrag,className,unstyled=false,style,...rest
}:RotaryKnobProps){
  const styled=!unstyled;
  if(!Number.isFinite(size)||size<=0||size>4096||!["relative","circular"].includes(input))throw new RangeError("Invalid knob geometry/input");
  const range={min,max,step,detents};
  assertRange(range);
  if(!Number.isFinite(value)||defaultValue!==undefined&&(!Number.isFinite(defaultValue)||defaultValue<min||defaultValue>max))throw new RangeError("Invalid slider value/default");
  if(!label.trim()||!scope.trim()||scope.length>512)throw new RangeError("Invalid control identity");
  const boundary=JSON.stringify([scope,revision,disabled,min,max,step,detents,value,context,unit,input,size]);
  const gesture=useRef<{origin:DragPoint|undefined;from:number}>({origin:undefined,from:value});
  const {store,latest,target:dial,geometry,allowed,drag,measure,keyDown}=useScopedValueDrag({
    boundary,disabled,values:{boundary,value,range,input,disabled,onPreview,onCommit},
    initial:():Local=>({preview:undefined,fine:false,focused:false}),
    geometry:{
      read:(x,y,w,h)=>[x,y,w,h].every(Number.isFinite)&&w>0&&h>0?{x:x+w/2,y:y+h/2}:undefined,
      same:(a,b)=>a.x===b.x&&a.y===b.y,
    },
    drag:{
      start:()=>{gesture.current.from=latest.current.value;store.setState({preview:latest.current.value,fine:false});},
      move:point=>{
        const g=gesture.current,p=latest.current;
        if(!g.origin){g.origin=point;return;}
        if(p.input==="circular"){
          const c=geometry.current;
          if(c)show(valueFromAngle(angleAround(point,c),store.getState().preview??p.value,p.range),false);
          return;
        }
        // Vertical travel sets the value; sideways distance from the start selects fine precision.
        const isFine=Math.abs(point.x-g.origin.x)>FINE_HOLD_PX;
        show(valueFromDrag(g.from,0,point.y-g.origin.y,p.range,{fine:isFine}),isFine);
      },
      commit:valid=>{
        const next=store.getState().preview,p=latest.current;
        store.setState({preview:undefined,fine:false});
        if(valid&&next!==undefined&&next!==p.value)p.onCommit(next);
        else if(valid)p.onPreview?.(p.value);
      },
      cancel:valid=>{
        store.setState({preview:undefined,fine:false});
        if(valid)latest.current.onPreview?.(latest.current.value);
      },
    },
  });
  const preview=useStore(store,s=>s.preview);
  const fine=useStore(store,s=>s.fine);
  const focused=useStore(store,s=>s.focused);
  const show=(next:number,isFine:boolean)=>{
    if(next===store.getState().preview&&isFine===store.getState().fine)return;
    store.setState({preview:next,fine:isFine});
    latest.current.onPreview?.(next);
  };

  const shown=preview??value;
  const commit=(next:number)=>{if(allowed()&&next!==latest.current.value)latest.current.onCommit(next);};
  // A knob turns clockwise for both Right and Up, so arrows do not flip in RTL.
  const onKeyDown=keyDown(action=>commit(applySliderKey(value,action,range)),{flipInRTL:false});
  const angle=knobAngle(shown,range);
  const canReset=defaultValue!==undefined&&defaultValue!==value;
  const dialSize=Math.max(44,size);
  return <View {...rest} {...{className:joinClasses("items-center gap-1",className)}} style={[{opacity:disabled?0.5:1},style]}>
    {!hideLabel?<Text {...{className:joinClasses(styled&&"text-text text-sm")}} numberOfLines={1}>{label}</Text>:null}
    <Transport disabled={disabled}
      onBegin={point=>{if(!allowed())return;gesture.current.origin=point;measure();drag.begin();}}
      onMove={(point,touches)=>{if(touches===1)drag.move(point);else drag.cancel();}}
      onRelease={()=>drag.release()}
      onCancel={()=>drag.cancel()}>
      <View ref={dial} collapsable={false} onLayout={measure}
        accessible accessibilityRole="adjustable" accessibilityLabel={label}
        accessibilityHint={input==="circular"?"Turn around the knob to set the value.":"Drag up to raise the value. Move sideways while dragging for fine control."}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={shown}
        aria-valuetext={formatStepValue(shown,step)+(unit??"")} aria-disabled={disabled}
        accessibilityState={{disabled}} accessibilityActions={disabled?[]:[{name:"increment",label:"Increase"},{name:"decrement",label:"Decrease"}]}
        onAccessibilityAction={event=>{
          if(event.nativeEvent.actionName==="increment")commit(applySliderKey(value,{kind:"step",steps:1},range));
          if(event.nativeEvent.actionName==="decrement")commit(applySliderKey(value,{kind:"step",steps:-1},range));
        }}
        onFocus={()=>store.setState({focused:true})}
        onBlur={()=>store.setState({focused:false})}
        {...{onKeyDown,focusable:!disabled,className:joinClasses(styled&&"border-2 bg-surface-sunken focus-visible:outline-none",
          styled&&(preview!==undefined?"border-accent":focused?"border-focus":"border-border"))}}
        style={{width:dialSize,height:dialSize,borderRadius:dialSize/2,alignItems:"center",justifyContent:"center",
          ...(Platform.OS==="web"?{cursor:disabled?"default":"grab",userSelect:"none",touchAction:"none"}:{})} as object}>
        <View pointerEvents="none" style={{position:"absolute",width:dialSize,height:dialSize,transform:[{rotate:`${angle}deg`}],alignItems:"center"}}>
          <View {...{className:joinClasses(styled&&"border-accent")}} style={{marginTop:6,width:0,height:dialSize*0.28,borderLeftWidth:3}}/>
        </View>
      </View>
    </Transport>
    {fine?<Text {...{className:joinClasses(styled&&"text-text-muted text-xs")}}>Fine adjustment</Text>:null}
    <View style={{flexDirection:"row",alignItems:"center",gap:4}}>
      <UnitInput scope={boundary} label={label+" value"} hideLabel value={shown} context={context} min={min} max={max} step={step}
        precision={Math.min(100,stepDecimalPlaces(step)+1)} disabled={disabled} unstyled={unstyled}
        onCommit={next=>commit(applySliderKey(next,{kind:"step",steps:0},range))} style={{width:context?104:72}}/>
      {unit&&!context?<Text {...{className:joinClasses(styled&&"text-text-muted text-xs")}}>{unit}</Text>:null}
      {canReset?<Pressable accessibilityRole="button" accessibilityLabel={"Reset "+label} disabled={disabled}
        onPress={()=>commit(defaultValue!)}
        {...{className:joinClasses("min-h-11 min-w-11 items-center justify-center",styled&&"rounded-control px-2 focus-visible:ring-2 focus-visible:ring-focus hover:bg-surface-sunken")}}>
        <Text {...{className:joinClasses(styled&&"text-text-muted text-xs")}}>Reset</Text>
      </Pressable>:null}
    </View>
  </View>;
}

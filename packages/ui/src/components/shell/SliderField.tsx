import {useRef} from "react";
import {I18nManager,Platform,Pressable,Text,View,type ViewProps} from "react-native";
import {useStore} from "zustand";
import {assertRange,formatStepValue,stepDecimalPlaces,type RangeConfig} from "./precision.ts";
import type {DragPoint,DragTransport} from "../gestures/drag-transport.ts";
import {PanResponderDrag} from "../gestures/PanResponderDrag.tsx";
import {joinClasses} from "../styles.ts";
import {useTargetSize} from "../theme/theme-context.ts";
import {nodeIsRTL} from "./shell-keys.ts";
import {applySliderKey,fractionOf,valueAtOffset} from "./slider-model.ts";
import {useScopedValueDrag} from "./useScopedValueDrag.ts";
import {UnitInput} from "./UnitInput.tsx";
import type {UnitContext} from "./unit-expression.ts";

/** Props for {@linkcode SliderField}. */
export interface SliderFieldProps extends Omit<ViewProps,"children">,RangeConfig {
  /** Document/parameter identity and host revision invalidate unfinished input. */
  scope?:string;revision?:string|number;
  label:string;
  /** Committed value. The field keeps only a drag preview of its own. */
  value:number;
  /** During a drag, for a live canvas preview. Never persist here. */
  onPreview?:(value:number)=>void;
  /** Exactly once per drag, key press, typed entry, screen-reader action or reset. */
  onCommit:(value:number)=>void;
  /** Shows a Reset button whenever the value differs from it. */
  defaultValue?:number;
  /** Unit text after the value, e.g. "%". Ignored when `context` is given. */
  unit?:string;
  /** Typed entry in units with conversion; the value is in the context's base unit. */
  context?:UnitContext;
  disabled?:boolean;
  /** Hide the visible label, e.g. inside a {@linkcode PropertyRow} that already shows it. It stays the accessible name. @default false */
  hideLabel?:boolean;
  /** Pointer recogniser. @default PanResponderDrag */
  transport?:DragTransport;
  className?:string;
  unstyled?:boolean;
}

type Local={preview:number|undefined;focused:boolean};

/**
 * Controlled precision slider with typed entry, reset and a bounded range.
 * Press or drag anywhere on the track; the thumb previews and the value
 * commits once on release. Escape or a second pointer cancels. Arrow keys
 * step (Shift ten, Alt a tenth), PageUp/PageDown move ten steps, Home/End
 * jump. Screen readers adjust it with increment and decrement. The row, the
 * Reset button and the track are at least the theme's `targetSize` tall (44pt
 * without a provider); the track fills from the reading-direction start.
 */
export function SliderField({
  scope="SliderField",revision=0,label,value,min,max,step,detents,onPreview,onCommit,defaultValue,unit,context,disabled=false,hideLabel=false,
  transport:Transport=PanResponderDrag,className,unstyled=false,style,...rest
}:SliderFieldProps){
  const styled=!unstyled;
  const target=useTargetSize();
  const range={min,max,step,detents};
  assertRange(range);
  if(!Number.isFinite(value)||defaultValue!==undefined&&(!Number.isFinite(defaultValue)||defaultValue<min||defaultValue>max))throw new RangeError("Invalid slider value/default");
  if(!label.trim()||!scope.trim()||scope.length>512)throw new RangeError("Invalid control identity");
  const boundary=JSON.stringify([scope,revision,disabled,min,max,step,detents,value,context,unit,defaultValue]);
  const rtl=useRef(I18nManager.isRTL);
  const pending=useRef<DragPoint|undefined>(undefined);
  const {store,latest,target:track,geometry,allowed,drag,measure,keyDown}=useScopedValueDrag({
    boundary,disabled,values:{boundary,value,range,disabled,onPreview,onCommit},
    initial:():Local=>({preview:undefined,focused:false}),
    geometry:{
      read:(x,_y,width)=>Number.isFinite(x)&&Number.isFinite(width)&&width>0?{x,width}:undefined,
      same:(a,b)=>a.x===b.x&&a.width===b.width,
      measured:()=>{rtl.current=nodeIsRTL(track.current)||I18nManager.isRTL;},
    },
    drag:{
      start:()=>{
        const next=pending.current?at(pending.current):latest.current.value;
        store.setState({preview:next});
        latest.current.onPreview?.(next);
      },
      move:point=>{
        const next=at(point);
        if(next===store.getState().preview)return;
        store.setState({preview:next});
        latest.current.onPreview?.(next);
      },
      commit:valid=>{
        const next=store.getState().preview;
        store.setState({preview:undefined});
        if(valid&&next!==undefined&&next!==latest.current.value)latest.current.onCommit(next);
        else if(valid)latest.current.onPreview?.(latest.current.value);
      },
      cancel:valid=>{
        store.setState({preview:undefined});
        if(valid)latest.current.onPreview?.(latest.current.value);
      },
    },
  });
  const preview=useStore(store,s=>s.preview);
  const focused=useStore(store,s=>s.focused);
  const at=(point:DragPoint)=>{
    const t=geometry.current;
    return t?valueAtOffset(point.x-t.x,t.width,latest.current.range,rtl.current):latest.current.value;
  };

  const shown=preview??value;
  const fraction=fractionOf(shown,range);
  const commit=(next:number)=>{if(allowed()&&next!==latest.current.value)latest.current.onCommit(next);};
  const onKeyDown=keyDown(action=>commit(applySliderKey(value,action,range)),{flipInRTL:true});
  const text=formatStepValue(shown,step)+(unit??"");
  const canReset=defaultValue!==undefined&&defaultValue!==value;
  return <View {...rest} {...{className:joinClasses("gap-1",className)}} style={[{opacity:disabled?0.5:1},style]}>
    <View style={{flexDirection:"row",alignItems:"center",gap:8,minHeight:target}}>
      {hideLabel?<View style={{flex:1}}/>:<Text {...{className:joinClasses(styled&&"text-text text-sm")}} style={{flex:1}} numberOfLines={1}>{label}</Text>}
      {canReset?<Pressable accessibilityRole="button" accessibilityLabel={"Reset "+label} disabled={disabled}
        onPress={()=>commit(defaultValue!)}
        // `min-h-11 min-w-11` give 44; a larger theme target goes inline so every host applies it.
        style={target>44?{minHeight:target,minWidth:target}:undefined}
        {...{className:joinClasses("min-h-11 min-w-11 items-center justify-center",styled&&"rounded-control px-2 focus-visible:ring-2 focus-visible:ring-focus hover:bg-surface-sunken")}}>
        <Text {...{className:joinClasses(styled&&"text-text-muted text-xs")}}>Reset</Text>
      </Pressable>:null}
      <UnitInput scope={boundary} label={label+" value"} hideLabel value={shown} context={context} min={min} max={max} step={step}
        precision={Math.min(100,stepDecimalPlaces(step)+1)} disabled={disabled}
        onCommit={next=>commit(applySliderKey(next,{kind:"step",steps:0},range))}
        style={{width:context?104:80}} unstyled={unstyled}/>
      {unit&&!context?<Text {...{className:joinClasses(styled&&"text-text-muted text-xs")}}>{unit}</Text>:null}
    </View>
    <Transport disabled={disabled}
      onBegin={point=>{if(!allowed())return;pending.current=point;drag.begin();}}
      onMove={(point,touches)=>{if(touches===1)drag.move(point);else drag.cancel();}}
      onRelease={()=>drag.release()}
      onCancel={()=>drag.cancel()}>
      <View ref={track} testID={rest.testID?`${rest.testID}-track`:undefined} collapsable={false} onLayout={measure}
        accessible accessibilityRole="adjustable" accessibilityLabel={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={shown} aria-valuetext={text}
        aria-disabled={disabled}
        accessibilityState={{disabled}} accessibilityActions={disabled?[]:[{name:"increment",label:"Increase"},{name:"decrement",label:"Decrease"}]}
        onAccessibilityAction={event=>{
          if(event.nativeEvent.actionName==="increment")commit(applySliderKey(value,{kind:"step",steps:1},range));
          if(event.nativeEvent.actionName==="decrement")commit(applySliderKey(value,{kind:"step",steps:-1},range));
        }}
        onFocus={()=>store.setState({focused:true})}
        onBlur={()=>store.setState({focused:false})}
        {...{onKeyDown,focusable:!disabled,onPointerEnter:measure,
          className:joinClasses(styled&&"rounded-control focus-visible:outline-none",styled&&focused&&"ring-2 ring-focus")}}
        style={{minHeight:target,justifyContent:"center",paddingHorizontal:14,...(Platform.OS==="web"?{cursor:disabled?"default":"pointer",userSelect:"none"}:{})} as object}>
        <View pointerEvents="none" {...{className:joinClasses(styled&&"rounded-control border border-border bg-surface-sunken")}}
          style={{height:6,flexDirection:"row",alignItems:"center"}}>
          {/* The fill is a border so forced-colors mode keeps it. */}
          <View {...{className:joinClasses(styled&&"border-accent")}} style={{width:`${fraction*100}%`,height:0,borderTopWidth:4}}/>
          {/* A zero-width wrapper centres the thumb on the fill's end in either direction. */}
          <View style={{width:0,alignItems:"center",overflow:"visible"}}>
            <View {...{className:joinClasses(styled&&"border-accent bg-surface-raised")}}
              style={{width:22,height:22,borderRadius:11,borderWidth:2}}/>
          </View>
        </View>
      </View>
    </Transport>
  </View>;
}

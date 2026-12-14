/*
 * Adapted from Universal Spatial Starter packages/ui/Lightbox.tsx
 * (6872649b249df88dd565d9fbb396608d3a76ab17, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron keeps the image and navigation behavior; uses its own Dialog, Button and tokens.
 */
import {useLayoutEffect,useRef,type ComponentType} from "react";
import {Image,I18nManager,Platform,Text,View,useWindowDimensions,type ImageSourcePropType,type ViewProps} from "react-native";
import {Button} from "../Button.tsx";
import {useLocalStore} from "../useLocalStore.ts";
import type {DialogProps} from "./Dialog.types.ts";
import {clampLightboxIndex,fitLightboxImage,lightboxArrowDelta} from "./lightbox-model.ts";

export interface LightboxImage {
  src:string|ImageSourcePropType|{readonly src:string};
  width:number;
  height:number;
  alt?:string;
}

export interface LightboxLabels {
  close?:string;
  previous?:string;
  next?:string;
  /** The navigator passes the displayed one-based index and total. */
  position?:(index:number,total:number)=>string;
}

export interface LightboxProps extends Pick<DialogProps,
  "safeAreaInsets"|"colorScheme"|"reduceMotion"|"size"|"testID"|"contentClassName"
> {
  title:string;
  images:readonly (string|LightboxImage)[];
  /** A zero-based image index. Bounded on every open and when the list shrinks. */
  initialIndex?:number;
  open:boolean;
  onClose:()=>void;
  labels?:LightboxLabels;
}

type KeyEvent=Parameters<NonNullable<ViewProps["onKeyDown"]>>[0];

function imageSource(input:LightboxImage["src"]):ImageSourcePropType {
  if(typeof input==="string")return {uri:input};
  if(typeof input==="object"&&input!==null&&"src" in input)return {uri:input.src};
  return input;
}

export function LightboxBody({Dialog,images,open,onClose,title,initialIndex=0,labels,...dialog}:
  LightboxProps&{Dialog:ComponentType<DialogProps>}){
  const window=useWindowDimensions();
  const count=images.length;
  const [draft,store]=useLocalStore(()=>clampLightboxIndex(initialIndex,count));
  const [columnWidth,layout]=useLocalStore(()=>0);
  const previous=useRef({open:false,initialIndex,count:0});
  useLayoutEffect(()=>{
    const prior=previous.current;
    previous.current={open,initialIndex,count};
    // A list resize alone keeps the current image if it is still present.
    const reset=open&&(!prior.open||prior.initialIndex!==initialIndex||prior.count===0);
    store.set(index=>clampLightboxIndex(reset?initialIndex:index,count));
  },[open,initialIndex,count,store]);
  if(!count)return null;
  const index=clampLightboxIndex(draft,count);
  const current=images[index]!;
  const sized=typeof current==="string"?undefined:current;
  const alt=sized?.alt?.trim();
  const web=Platform.OS==="web";
  const closeLabel=labels?.close??"Close image";
  const position=labels?.position?.(index+1,count)??`Image ${index+1} of ${count}`;
  const availableWidth=columnWidth>0?columnWidth:Math.max(1,window.width-96);
  const frame=fitLightboxImage({width:availableWidth,height:window.height*0.54},sized);
  const move=(delta:number)=>{store.set(value=>clampLightboxIndex(value+delta,count));};
  const onKeyDown=(event:KeyEvent)=>{
    if(!web||!open||count<2)return;
    const {key,altKey,ctrlKey,metaKey,shiftKey}=(event.nativeEvent??event) as unknown as
      {key:string;altKey?:boolean;ctrlKey?:boolean;metaKey?:boolean;shiftKey?:boolean};
    if(altKey||ctrlKey||metaKey||shiftKey)return;
    const delta=lightboxArrowDelta(key,I18nManager.isRTL);
    if(!delta)return;
    event.preventDefault?.();
    event.stopPropagation?.();
    move(delta);
  };
  return (
    <Dialog {...dialog} size={dialog.size??"lg"} title={title} open={open} backdropLabel={closeLabel}
      onOpenChange={next=>{if(!next)onClose();}}>
      <View onKeyDown={onKeyDown} {...{className:"gap-3"}}>
        <View {...{className:"flex-row justify-end"}}>
          <Button title={closeLabel} variant="secondary" onPress={onClose}/>
        </View>
        <View onLayout={e=>layout.set(e.nativeEvent.layout.width)} style={{width:"100%",alignItems:"center"}}>
          <View style={{...frame,overflow:"hidden"}} {...{className:"rounded-card bg-surface-sunken"}}>
            <Image source={imageSource(sized?.src??(current as string))} resizeMode="contain"
              // RN Web uses its image node's alt text. A wrapping image role would
              // expose the same description twice.
              accessibilityRole={alt&&!web?"image":undefined} accessible={!!alt} accessibilityLabel={alt}
              aria-hidden={!alt||undefined} importantForAccessibility={alt?"auto":"no"} style={{width:"100%",height:"100%"}}/>
          </View>
        </View>
        {count>1?(
          <View {...{className:"flex-row flex-wrap items-center justify-between gap-2"}}>
            <Button variant="secondary" title={labels?.previous??"Previous image"} disabled={index===0} onPress={()=>move(-1)}/>
            <Text accessibilityLiveRegion="polite" aria-live="polite" {...{className:"text-sm text-text-muted"}}>{position}</Text>
            <Button variant="secondary" title={labels?.next??"Next image"} disabled={index===count-1} onPress={()=>move(1)}/>
          </View>
        ):null}
      </View>
    </Dialog>
  );
}

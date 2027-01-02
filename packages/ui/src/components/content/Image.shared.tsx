"use client";
import type { ComponentType, ReactNode } from "react";
import { Image as NativeImage, View, useColorScheme, type ImageResizeMode, type ImageSourcePropType } from "react-native";
import { useLocalStore } from "../useLocalStore.ts";
import { joinClasses } from "../styles.ts";
import type { ContentImageSource, ImageProps } from "./Image.tsx";

/** What a host renderer receives to draw one picture inside the frame. */
export interface PictureProps {
  source:ContentImageSource;
  fit:ImageResizeMode;
  onLoad?:()=>void;
  onError?:()=>void;
}
export type PictureComponent = ComponentType<PictureProps>;

export function pictureSrc(source:ContentImageSource):string|number{
  return typeof source==="object"?source.src:source;
}

/** React Native's own Image, absolutely filling the frame. Needs no Expo or web image module. */
export function NativePicture({source,fit,onLoad,onError}:PictureProps){
  const src=pictureSrc(source);
  const image:ImageSourcePropType=typeof src==="number"?src:{uri:src};
  return <NativeImage source={image} resizeMode={fit} accessible={false}
    style={{position:"absolute",width:"100%",height:"100%"}} onLoad={onLoad} onError={onError}/>;
}

function ImageLayers({Picture,source,placeholder,fallback,fit}:{
  Picture:PictureComponent;
  source:ContentImageSource;
  placeholder?:ContentImageSource;
  fallback?:ReactNode;
  fit:ImageResizeMode;
}){
  const [state,store]=useLocalStore<"loading"|"ready"|"failed">(()=>"loading");
  const decorative={accessible:false,accessibilityElementsHidden:true,importantForAccessibility:"no-hide-descendants" as const,"aria-hidden":true};
  return <View {...decorative} style={{width:"100%",height:"100%",alignItems:"center",justifyContent:"center"}}>
    {state!=="ready"&&placeholder?<Picture source={placeholder} fit={fit}/>:null}
    {state==="failed"?fallback:<Picture source={source} fit={fit}
      onLoad={()=>store.set("ready")} onError={()=>store.set("failed")}/>}
  </View>;
}

/**
 * The frame, accessible name and loading layers every Image build shares. Each
 * build passes the component that draws a picture on its host.
 */
export function ImageFrame({Picture,source,alt,darkSource,scheme,fit="cover",aspectRatio,placeholder,fallback,rounded=true,className,style,testID}:ImageProps&{Picture:PictureComponent}){
  const systemScheme=useColorScheme();
  const chosen=(scheme??systemScheme)==="dark"&&darkSource!==undefined?darkSource:source;
  const ratio=aspectRatio??(typeof chosen==="object"?chosen.width/chosen.height:undefined);
  if(ratio!==undefined&&(!Number.isFinite(ratio)||ratio<=0))throw new RangeError("Image aspectRatio must be positive and finite");
  const hidden=alt.trim().length===0;
  const key=pictureSrc(chosen);
  return <View testID={testID} accessible={!hidden} accessibilityRole={hidden?undefined:"image"}
    accessibilityLabel={hidden?undefined:alt} aria-hidden={hidden||undefined} accessibilityElementsHidden={hidden}
    importantForAccessibility={hidden?"no-hide-descendants":undefined}
    style={[ratio===undefined?undefined:{aspectRatio:ratio},style]}
    {...{className:joinClasses("relative overflow-hidden bg-surface-sunken",rounded&&"rounded-control",className)}}>
    <ImageLayers key={key} Picture={Picture} source={chosen} placeholder={placeholder} fallback={fallback} fit={fit}/>
  </View>;
}

"use client";
import { SolitoImage } from "solito/image";
import type { ComponentProps, ReactNode } from "react";
import { Image as NativeImage, View, useColorScheme, type ImageResizeMode, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { useLocalStore } from "../useLocalStore.ts";
import { joinClasses } from "../styles.ts";

export type ContentImageSource = string | number | { readonly src:string; readonly width:number; readonly height:number };

export interface ImageProps {
  source:ContentImageSource;
  /** Empty alt means decorative, such as a swatch beside its own visible name. */
  alt:string;
  darkSource?:ContentImageSource;
  /** Pass the app's explicit scheme for themed SSR or when overriding system appearance. */
  scheme?:"light"|"dark";
  fit?:ImageResizeMode;
  aspectRatio?:number;
  placeholder?:ContentImageSource;
  /** Decorative fallback content. The frame keeps the same accessible name. */
  fallback?:ReactNode;
  rounded?:boolean;
  className?:string;
  style?:StyleProp<ViewStyle>;
  testID?:string;
}

function Picture({source,fit,onLoad,onError}:{
  source:ContentImageSource;
  fit:ImageResizeMode;
  onLoad?:()=>void;
  onError?:()=>void;
}){
  const src=typeof source==="object"?source.src:source;
  // Solito 5 rejects repeat. Preserve RN's tiling for that mode only.
  if(fit==="repeat"){
    const tile:ImageSourcePropType=typeof src==="number"?src:{uri:src};
    return <NativeImage source={tile} resizeMode="repeat" accessible={false}
      style={{position:"absolute",width:"100%",height:"100%"}} onLoad={onLoad} onError={onError}/>;
  }
  // Metro asset IDs are numbers. Solito passes them through to expo-image
  // even though its shared src declaration uses Next's web type.
  return <SolitoImage src={src as ComponentProps<typeof SolitoImage>["src"]}
    alt="" fill unoptimized {...(fit==="none"?{contentFit:"none" as const}:{resizeMode:fit})}
    onLoadingComplete={onLoad} onError={onError}/>;
}

function ImageLayers({source,placeholder,fallback,fit}:{source:ContentImageSource;placeholder?:ContentImageSource;fallback?:ReactNode;fit:ImageResizeMode}){
  const [state,store]=useLocalStore<"loading"|"ready"|"failed">(()=>"loading");
  const decorative={accessible:false,accessibilityElementsHidden:true,importantForAccessibility:"no-hide-descendants" as const,"aria-hidden":true};
  return <View {...decorative} style={{width:"100%",height:"100%",alignItems:"center",justifyContent:"center"}}>
    {state!=="ready"&&placeholder?<Picture source={placeholder} fit={fit}/>:null}
    {state==="failed"?fallback:<Picture source={source} fit={fit}
      onLoad={()=>store.set("ready")} onError={()=>store.set("failed")}/>}
  </View>;
}

/** Theme-aware content image with one accessible name and stable layout during loading. */
export function Image({source,alt,darkSource,scheme,fit="cover",aspectRatio,placeholder,fallback,rounded=true,className,style,testID}:ImageProps){
  const systemScheme=useColorScheme();
  const chosen=(scheme??systemScheme)==="dark"&&darkSource!==undefined?darkSource:source;
  const ratio=aspectRatio??(typeof chosen==="object"?chosen.width/chosen.height:undefined);
  if(ratio!==undefined&&(!Number.isFinite(ratio)||ratio<=0))throw new RangeError("Image aspectRatio must be positive and finite");
  const hidden=alt.trim().length===0;
  const key=typeof chosen==="object"?chosen.src:chosen;
  return <View testID={testID} accessible={!hidden} accessibilityRole={hidden?undefined:"image"}
    accessibilityLabel={hidden?undefined:alt} aria-hidden={hidden||undefined} accessibilityElementsHidden={hidden}
    importantForAccessibility={hidden?"no-hide-descendants":undefined}
    style={[ratio===undefined?undefined:{aspectRatio:ratio},style]}
    {...{className:joinClasses("relative overflow-hidden bg-surface-sunken",rounded&&"rounded-control",className)}}>
    <ImageLayers key={key} source={chosen} placeholder={placeholder} fallback={fallback} fit={fit}/>
  </View>;
}

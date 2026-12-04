import type { ReactNode } from "react";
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

function resolveSource(value:ContentImageSource):ImageSourcePropType {
  if(typeof value==="number") return value;
  return typeof value==="string"?{uri:value}:{uri:value.src,width:value.width,height:value.height};
}

function ImageLayers({source,placeholder,fallback,fit}:{source:ContentImageSource;placeholder?:ContentImageSource;fallback?:ReactNode;fit:ImageResizeMode}){
  const [state,store]=useLocalStore<"loading"|"ready"|"failed">(()=>"loading");
  const fill={position:"absolute" as const,width:"100%" as const,height:"100%" as const};
  const decorative={accessible:false,accessibilityElementsHidden:true,importantForAccessibility:"no-hide-descendants" as const,"aria-hidden":true};
  return <View {...decorative} style={{width:"100%",height:"100%",alignItems:"center",justifyContent:"center"}}>
    {state!=="ready"&&placeholder?<NativeImage source={resolveSource(placeholder)} resizeMode={fit} style={fill} accessible={false}/>:null}
    {state==="failed"?fallback:<NativeImage source={resolveSource(source)} resizeMode={fit} style={fill} accessible={false}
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

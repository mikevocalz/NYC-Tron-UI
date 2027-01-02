"use client";
import { SolitoImage } from "solito/image";
import type { ComponentProps, ReactNode } from "react";
import type { ImageResizeMode, StyleProp, ViewStyle } from "react-native";
import { ImageFrame, NativePicture, pictureSrc, type PictureProps } from "./Image.shared.tsx";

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

function Picture(props:PictureProps){
  const {source,fit,onLoad,onError}=props;
  // Solito 5 rejects repeat. Preserve RN's tiling for that mode only.
  if(fit==="repeat")return <NativePicture {...props}/>;
  // Metro asset IDs are numbers. Solito passes them through to expo-image
  // even though its shared src declaration uses Next's web type.
  return <SolitoImage src={pictureSrc(source) as ComponentProps<typeof SolitoImage>["src"]}
    alt="" fill unoptimized {...(fit==="none"?{contentFit:"none" as const}:{resizeMode:fit})}
    onLoadingComplete={onLoad} onError={onError}/>;
}

/** Theme-aware content image with one accessible name and stable layout during loading. */
export function Image({source,alt,darkSource,scheme,fit,aspectRatio,placeholder,fallback,rounded,className,style,testID}:ImageProps){
  return <ImageFrame Picture={Picture} source={source} alt={alt} darkSource={darkSource} scheme={scheme} fit={fit}
    aspectRatio={aspectRatio} placeholder={placeholder} fallback={fallback} rounded={rounded}
    className={className} style={style} testID={testID}/>;
}

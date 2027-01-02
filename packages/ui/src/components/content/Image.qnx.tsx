"use client";
import { ImageFrame, NativePicture } from "./Image.shared.tsx";
import type { ImageProps } from "./Image.tsx";

export type { ContentImageSource, ImageProps } from "./Image.tsx";

/**
 * Image for React Native QNX and Marathon. Same frame, name and loading layers
 * as the default build, but every picture is React Native's Image: the QNX
 * bundle has no expo-image module and cannot include solito.
 */
export function Image({source,alt,darkSource,scheme,fit,aspectRatio,placeholder,fallback,rounded,className,style,testID}:ImageProps){
  return <ImageFrame Picture={NativePicture} source={source} alt={alt} darkSource={darkSource} scheme={scheme} fit={fit}
    aspectRatio={aspectRatio} placeholder={placeholder} fallback={fallback} rounded={rounded}
    className={className} style={style} testID={testID}/>;
}

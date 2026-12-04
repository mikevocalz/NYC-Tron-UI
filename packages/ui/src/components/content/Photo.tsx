import { Image, type ContentImageSource, type ImageProps } from "./Image.tsx";

export interface PhotoSource {
  readonly src:ContentImageSource;
  /** Optional low-resolution source shown until the photograph decodes. */
  readonly placeholder?:ContentImageSource;
}
export interface PhotoProps extends Omit<ImageProps,"source"|"darkSource"|"placeholder"|"fit"> {
  image:PhotoSource;
}
/** A cover-cropped catalog photograph. Host-specific source optimization stays outside Tron. */
export function Photo({image,...props}:PhotoProps){
  return <Image {...props} source={image.src} placeholder={image.placeholder} fit="cover"/>;
}

import { Image } from "./Image.qnx.tsx";
import type { PhotoProps } from "./Photo.tsx";

export type { PhotoProps, PhotoSource } from "./Photo.tsx";

/** Photo for React Native QNX and Marathon: the default Photo over the QNX Image. */
export function Photo({image,...props}:PhotoProps){
  return <Image {...props} source={image.src} placeholder={image.placeholder} fit="cover"/>;
}

import {Dialog} from "./Dialog.native.tsx";
import {LightboxBody,type LightboxProps} from "./Lightbox.shared.tsx";
export type {LightboxImage,LightboxLabels,LightboxProps} from "./Lightbox.shared.tsx";

export function Lightbox(props:LightboxProps){
  return <LightboxBody {...props} Dialog={Dialog}/>;
}

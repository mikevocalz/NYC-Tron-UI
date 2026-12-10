import {KitProgressBar} from "./ProgressBar.shared.tsx";
import {circularProgressModel,type CircularProgressProps} from "./CircularProgress.types.ts";
export type {CircularProgressProps} from "./CircularProgress.types.ts";

/** Linear fallback for hosts without an Expo circular native indicator. */
export function CircularProgress(props:CircularProgressProps) {
  circularProgressModel(props);
  return <KitProgressBar {...props} showValue/>;
}

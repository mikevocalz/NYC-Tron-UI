import {sliderKeyAction} from "../shell/slider-model.ts";

/** What a key press asks an adjustable control to do; see {@linkcode adjustKey}. */
export type AdjustIntent=
  |{readonly kind:"step";readonly direction:-1|1}
  |{readonly kind:"page";readonly direction:-1|1}
  |{readonly kind:"min"}
  |{readonly kind:"max"}
  |{readonly kind:"cancel"};

/**
 * Maps a key name to an adjustable-control intent, following the ARIA slider
 * pattern: arrows step, Page Up/Down take a large step, Home/End jump to the ends,
 * Escape cancels a drag. With `rtl`, Left increases and Right decreases, so the
 * arrow keys follow a track drawn right to left. Up/Down never flip.
 */
export function adjustKey(key:string|undefined,rtl=false):AdjustIntent|undefined{
  if(key==="Escape")return {kind:"cancel"};
  // The slider key map without Shift or Alt: arrows are one step, pages ten.
  const action=sliderKeyAction(key??"",{rtl});
  if(!action)return undefined;
  if(action.kind!=="step")return {kind:action.kind};
  return {kind:Math.abs(action.steps)===1?"step":"page",direction:action.steps>0?1:-1};
}

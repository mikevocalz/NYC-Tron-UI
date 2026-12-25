import {arrowStep as rovingArrowStep,nextRovingIndex,nodeIsRTL as sharedNodeIsRTL} from "../roving-focus.ts";

/**
 * Keyboard helpers shared by the studio shell controls. React Native Web
 * delivers a browser KeyboardEvent as `nativeEvent`; desktop hosts can
 * deliver the same fields. Hosts without key events use the native
 * screen-reader actions alongside these rules.
 *
 * Horizontal arrows follow reading direction: in RTL, ArrowLeft moves to the
 * next item. Vertical arrows never flip.
 */
export interface ShellKey {
  readonly key:string;
  readonly altKey:boolean;
  readonly ctrlKey:boolean;
  readonly metaKey:boolean;
  readonly shiftKey:boolean;
  preventDefault():void;
  stopPropagation():void;
  readonly target:unknown;
}

/** Read the key data from an RN web or desktop keydown event. */
export function shellKey(event:unknown):ShellKey{
  const e=event as Record<string,unknown>&{nativeEvent?:Record<string,unknown>;preventDefault?:()=>void;stopPropagation?:()=>void;currentTarget?:unknown;target?:unknown};
  const n=e.nativeEvent??e;
  return {
    key:String(n.key??""),altKey:!!n.altKey,ctrlKey:!!n.ctrlKey,metaKey:!!n.metaKey,shiftKey:!!n.shiftKey,
    preventDefault:()=>e.preventDefault?.(),stopPropagation:()=>e.stopPropagation?.(),
    target:e.currentTarget??e.target,
  };
}

/** Orientation of a list of focus stops. */
export type ShellAxis="horizontal"|"vertical";

// Anything but "horizontal" has always meant the vertical arrows here.
const shellAxis=(axis:ShellAxis):ShellAxis=>axis==="horizontal"?"horizontal":"vertical";

/** +1/-1 for an arrow that moves along `axis`, or null for any other key. */
export function arrowStep(key:string,axis:ShellAxis,rtl:boolean):1|-1|null{
  return rovingArrowStep(key,shellAxis(axis),rtl);
}

/**
 * Roving focus target for arrows (wrapping), Home and End over the enabled
 * entries of `disabled`. `current` -1 enters at the first or last stop.
 * Returns null for any other key or when every entry is disabled.
 */
export function rovingTarget(current:number,key:string,disabled:readonly boolean[],axis:ShellAxis,rtl:boolean):number|null{
  return nextRovingIndex(current,key,disabled,{axis:shellAxis(axis),rtl,wrap:true});
}

/** True when a DOM node on RN web lays out right to left. Native callers use I18nManager. */
export function nodeIsRTL(node:unknown):boolean{
  return sharedNodeIsRTL(node);
}

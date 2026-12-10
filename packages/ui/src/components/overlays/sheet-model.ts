/*
 * Behaviour adapted from NYC-MON packages/ui/BottomSheet.tsx (MIT),
 * mikevocalz/nyc-mon commit 5ed8cf8322c685c86dbe03f4ac7b801255d1b907.
 * Copyright (c) 2025 Gursel Cakar, MIT. Notices: THIRD_PARTY_NOTICES.md.
 * Modified for NYC-Tron UI (2026-11): pure validation split out of the
 * component; snap points are the app's, not fixed at 55% / 85%.
 */
/**
 * Pure rules for `Sheet`: snap point validation and the close label check.
 * No React or React Native import, so the rules are unit tested directly.
 */

/**
 * A height the sheet can rest at, as @expo/ui's universal `BottomSheet`
 * takes it. `fraction` and `height` are honoured on iOS and web; Android
 * snaps them to the nearest of `half` / `full`.
 */
export type SheetSnapPoint="half"|"full"|{fraction:number}|{height:number};

/**
 * Checks `snapPoints` and returns them unchanged, or `undefined` for an
 * empty or missing list (the sheet then sizes to its content). Throws
 * RangeError for a fraction outside (0, 1], a height that is not a positive
 * finite number, or any other value.
 */
export function resolveSnapPoints(snapPoints:readonly SheetSnapPoint[]|undefined):SheetSnapPoint[]|undefined{
  if(snapPoints===undefined)return undefined;
  if(!Array.isArray(snapPoints))throw new RangeError("Sheet snapPoints must be an array");
  if(snapPoints.length===0)return undefined;
  for(const point of snapPoints){
    if(point==="half"||point==="full")continue;
    if(point&&typeof point==="object"&&"fraction" in point){
      const {fraction}=point;
      if(typeof fraction!=="number"||!Number.isFinite(fraction)||fraction<=0||fraction>1)
        throw new RangeError(`Sheet snap fraction must be greater than 0 and at most 1, got ${String(fraction)}`);
      continue;
    }
    if(point&&typeof point==="object"&&"height" in point){
      const {height}=point;
      if(typeof height!=="number"||!Number.isFinite(height)||height<=0)
        throw new RangeError(`Sheet snap height must be a positive number of points, got ${String(height)}`);
      continue;
    }
    throw new RangeError(`Invalid sheet snap point ${JSON.stringify(point)}`);
  }
  return [...snapPoints];
}

/** Returns the trimmed close label. Throws TypeError when it is missing or blank. */
export function requireCloseLabel(closeLabel:string|undefined):string{
  const label=typeof closeLabel==="string"?closeLabel.trim():"";
  if(!label)throw new TypeError("Sheet needs a closeLabel: the close control has no visible name");
  return label;
}

/** Returns the trimmed title. Throws TypeError when it is missing or blank. */
export function requireSheetTitle(title:string|undefined):string{
  const text=typeof title==="string"?title.trim():"";
  if(!text)throw new TypeError("Sheet needs a title: it names the sheet for screen readers");
  return text;
}

/** A content-sized sheet has no addressable snap points. */
export function isSheetSnapIndex(index:number, count:number):boolean{
  return Number.isInteger(index)&&index>=0&&index<count;
}

export function sheetSnapHeight(point:SheetSnapPoint,viewport:number):number{
  const height=point==="half"?viewport/2:point==="full"?viewport:"fraction" in point?viewport*point.fraction:point.height;
  return Math.round(Math.max(0,Math.min(height,viewport)));
}

/** Material 3 can settle only at its partial or expanded anchor. */
export function androidSheetSnap(point:SheetSnapPoint,viewport:number):"partial"|"expanded"{
  if(point==="half")return "partial";
  if(point==="full")return "expanded";
  return sheetSnapHeight(point,viewport)>=viewport*0.75?"expanded":"partial";
}

export function nearestSheetSnap(heights:readonly number[],height:number,current:number):number{
  let nearest=current,distance=Math.abs((heights[current]??Infinity)-height);
  for(let i=0;i<heights.length;i++){
    const delta=Math.abs(heights[i]!-height);
    if(delta<distance){nearest=i;distance=delta;}
  }
  return nearest;
}

/** Navigate by visible height without assuming the consumer ordered the array. */
export function adjacentSheetSnap(heights:readonly number[],current:number,key:string):number{
  const ordered=heights.map((height,index)=>({height,index})).sort((a,b)=>a.height-b.height);
  const at=ordered.findIndex(item=>item.index===current);
  if(at<0)return current;
  if(key==="Home")return ordered[0]!.index;
  if(key==="End")return ordered[ordered.length-1]!.index;
  if(key==="ArrowUp")return ordered[Math.min(at+1,ordered.length-1)]!.index;
  if(key==="ArrowDown")return ordered[Math.max(0,at-1)]!.index;
  return current;
}

/** Visible vertical space for a browser sheet when a virtual keyboard or zoom shrinks the viewport. */
export function sheetViewport(layoutHeight:number,visualHeight:number,visualTop:number){
  const top=Math.min(layoutHeight,Math.max(0,visualTop));
  const height=Math.max(0,Math.min(visualHeight,layoutHeight-top));
  return {height,bottom:layoutHeight-top-height};
}

export const SHEET_TARGET_SIZE=44;
export const SHEET_HEADER_MIN=SHEET_TARGET_SIZE+8;

export function visibleSheetSnapHeight(point:SheetSnapPoint,viewport:number,minimum:number):number{
  return Math.min(viewport,Math.max(minimum,sheetSnapHeight(point,viewport)));
}

export type SheetPresentation={phase:"hidden"|"presented"|"dismissing"|"dismissed";generation:number};
type SheetPresentationEvent=
  |{type:"sync";open:boolean}
  |{type:"closing"|"closed";generation:number};

/** A native surface finishes closing before it can be presented again. */
export function sheetPresentation(state:SheetPresentation,event:SheetPresentationEvent):SheetPresentation{
  if(event.type==="sync"){
    if(state.phase==="dismissed")return {phase:event.open?"presented":"hidden",generation:state.generation+1};
    if(state.phase==="hidden"&&event.open)return {...state,phase:"presented"};
    if(state.phase==="presented"&&!event.open)return {...state,phase:"dismissing"};
    return state;
  }
  if(event.generation!==state.generation||state.phase==="hidden"||state.phase==="dismissed")return state;
  if(event.type==="closed")return {...state,phase:"dismissed"};
  return state.phase==="presented"?{...state,phase:"dismissing"}:state;
}

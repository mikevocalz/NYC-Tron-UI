export type TronIconVariant="outline"|"filled";
export type TronIconState="idle"|"hover"|"pressed"|"selected"|"disabled"|"loading"|"success"|"error"|"recording";
export type TronIconSize="xs"|"sm"|"toolbar"|"default"|"touch"|"feature"|"hero";
export interface TronIconOptions {
 selected?:boolean;disabled?:boolean;loading?:boolean;hovered?:boolean;pressed?:boolean;
 status?:"idle"|"success"|"error"|"recording";size?:number|TronIconSize;
 color?:string;selectedColor?:string;disabledColor?:string;successColor?:string;
 errorColor?:string;
 /** @deprecated No effect: icons have no built-in light/dark palette. Pass theme colors instead. */
 appearance?:"light"|"dark";reducedMotion?:boolean;
}
export interface TronIconPresentation {
 readonly state:TronIconState;readonly variant:TronIconVariant;readonly color:string;
 readonly size:number;readonly opacity:number;readonly animated:boolean;readonly durationMs:number;
}
/** @deprecated Use `TronIconVariant`. */
export type ForgeIconVariant=TronIconVariant;
/** @deprecated Use `TronIconState`. */
export type ForgeIconState=TronIconState;
/** @deprecated Use `TronIconSize`. */
export type ForgeIconSize=TronIconSize;
/** @deprecated Use `TronIconOptions`. */
export interface ForgeIconOptions extends TronIconOptions {}
/** @deprecated Use `TronIconPresentation`. */
export interface ForgeIconPresentation extends TronIconPresentation {}
export const iconGroups:Readonly<Record<string,string>>;
export const iconCategories:readonly string[];
export const iconIds:readonly string[];
export function hasIconId(id:string):boolean;
export function getIconMetadata(id:string):Readonly<{id:string;category:string;slug:string;label:string}>|undefined;
export function iconsInCategory(category:string):string[];
export function searchIcons(query:string):string[];
/** Catalog IDs (`category/slug`) that have finished outline and filled artwork. */
export const glyphIds:readonly string[];
export const glyphs:Readonly<Record<string,{outline:readonly (readonly string[])[];filled:readonly (readonly string[])[]}>>;
/** Artwork for a catalog ID; `undefined` for bare slugs, unknown IDs or missing artwork. */
export function getGlyph(id:string,variant?:TronIconVariant):readonly (readonly string[])[]|undefined;
/** Icon color option -> `@nyc-tron/core` theme color key. */
export const iconColorTokens:Readonly<{color:"text";selectedColor:"primary";disabledColor:"textMuted";successColor:"accent";errorColor:"danger"}>;
/** Map theme colors to icon color options; unset keys are omitted so `currentColor` applies. */
export function iconColorsFromTheme(colors:Readonly<Partial<Record<"text"|"primary"|"textMuted"|"accent"|"danger",string>>>):Readonly<Pick<TronIconOptions,"color"|"selectedColor"|"disabledColor"|"successColor"|"errorColor">>;
export const iconSizes:Readonly<Record<string,number>>;
export const iconStroke:Readonly<{size:number;width:number;cap:string;join:string}>;
export const iconMotion:Readonly<Record<string,number>>;
export const iconStates:readonly TronIconState[];
export function resolveIconState(options?:TronIconOptions):TronIconPresentation;
export function riveIconInputs(options?:TronIconOptions):Readonly<Record<string,string|boolean>>;

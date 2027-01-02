/**
 * Native theme-resource adapter input. Tailwind CSS v4/Uniwind remains the
 * consuming app's theme source; this does NOT replace its @theme variables.
 *
 * Every color and radius key corresponds to one CSS variable that component
 * recipes read (docs/THEME_TOKENS.md); TRON_THEME_TOKENS is that mapping.
 */
export interface TronThemeColors {
  readonly primary:string; readonly onPrimary:string;
  readonly surfaceRaised:string; readonly surfaceSunken:string;
  readonly border:string; readonly text:string; readonly textMuted:string;
  readonly focus:string;
  /** Optional: added after the first release; recipes using it stay unstyled without it. */
  readonly danger?:string; readonly onDanger?:string; readonly accent?:string;
  /** Optional status tones for Banner, Badge and ErrorMessage marks (2026-11-05). */
  readonly info?:string; readonly success?:string;
  /**
   * Optional photo and video surfaces (2026-12-25): `canvas` sits behind
   * every photo and viewfinder; `scrim` sits under any text drawn on an
   * image. Use an opaque `scrim` of at least 60 % black: white text on it
   * over a white photo is 5.74:1.
   */
  readonly canvas?:string; readonly scrim?:string;
}
/** Pre-alignment names, still accepted and still readable on validated themes. */
export interface TronThemeColorAliases {
  /** @deprecated Use `surfaceRaised`. */ readonly surface:string;
  /** @deprecated Use `text`. */ readonly foreground:string;
  /** @deprecated Use `textMuted`. */ readonly muted:string;
  /** @deprecated Use `surfaceSunken`; no component reads a page background. */ readonly background:string;
}
export interface TronThemeShape {
  readonly controlRadius:number; readonly cardRadius:number; readonly borderWidth:number;
  /** @deprecated Use `cardRadius`. */ readonly surfaceRadius:number;
}
/** A cubic Bézier easing curve as its two control points: x1, y1, x2, y2. */
export type TronEasingCurve=readonly [number,number,number,number];
/** Named easing curves shared by every animated component. */
export interface TronEasing {
  /** Moves that start and end on screen. */
  readonly standard:TronEasingCurve;
  /** Larger moves that need a stronger arrival, such as a connected transition. */
  readonly emphasized:TronEasingCurve;
  /** Content leaving the screen. */
  readonly exit:TronEasingCurve;
}
export interface TronThemeMotion {
  readonly fastMs:number;
  readonly standardMs:number;
  /** Optional (2026-12-25): a shared element moving between two screens. Read it through `themeMotion`. */
  readonly connectedMs?:number;
  /** Optional (2026-12-25): named easing curves. Read them through `themeMotion`. */
  readonly easing?:TronEasing;
}
export interface TronTheme {
  readonly colors:TronThemeColors&TronThemeColorAliases;
  readonly shape:TronThemeShape;
  readonly density:"comfortable"|"compact"|"touch";
  readonly motion:TronThemeMotion;
  /**
   * Optional (2026-12-31): the smallest press target, in layout units, that
   * Tron controls draw. At least 44. Read it through `themeTargetSize` (or
   * `useTargetSize()` in `@nyc-tron/ui`), which returns 44 when it is unset.
   * Size it for the panel with `minTargetSize`: a 277.8 ppi screen at pixel
   * ratio 1 needs 80.
   */
  readonly targetSize?:number;
}
/** Input accepts either the current key or its deprecated alias for each value. */
export interface TronThemeInput {
  readonly colors:Partial<TronThemeColors>&Partial<TronThemeColorAliases>;
  readonly shape:Partial<TronThemeShape>&{readonly controlRadius:number;readonly borderWidth:number};
  readonly density:TronTheme["density"];
  readonly motion:TronTheme["motion"];
  readonly targetSize?:number;
}

/** Theme key -> CSS variable read by component recipes. */
export const TRON_THEME_TOKENS={
  colors:{
    primary:"--color-primary",onPrimary:"--color-on-primary",
    surfaceRaised:"--color-surface-raised",surfaceSunken:"--color-surface-sunken",
    border:"--color-border",text:"--color-text",textMuted:"--color-text-muted",
    danger:"--color-danger",onDanger:"--color-on-danger",accent:"--color-accent",
    info:"--color-info",success:"--color-success",
    canvas:"--color-canvas",scrim:"--color-scrim",
    focus:"--color-focus",
  },
  shape:{controlRadius:"--radius-control",cardRadius:"--radius-card"},
} as const satisfies {
  colors:Record<keyof TronThemeColors,string>;
  shape:Record<"controlRadius"|"cardRadius",string>;
};
/** Theme values that are native adapter metrics with no CSS class token. */
export const TRON_NATIVE_METRICS=["shape.borderWidth","density","motion.fastMs","motion.standardMs","motion.connectedMs","motion.easing","targetSize"] as const;

/** The default and smallest press target, in layout units (44 pt, Apple's minimum). */
export const TRON_TARGET_SIZE=44;

const COLOR_ALIASES=[["surfaceRaised","surface"],["text","foreground"],["textMuted","muted"],["surfaceSunken","background"]] as const;
const REQUIRED_COLORS=["primary","onPrimary","surfaceRaised","surfaceSunken","border","text","textMuted","focus"] as const;
const OPTIONAL_COLORS=["danger","onDanger","accent","info","success","canvas","scrim"] as const;

// The current key wins over its alias. Validated themes expose both names,
// so `{...theme.colors, text: "#111"}` still carries the old `foreground`;
// treating that as a conflict would break the common spread-and-override.
function pick<T>(current:T|undefined,alias:T|undefined):T|undefined{
  return current??alias;
}
const isColor=(c:unknown)=>typeof c==="string"&&c.trim().length>0;

export function validateTheme(theme:TronThemeInput):TronTheme {
  const input=theme.colors as Record<string,string|undefined>;
  const resolved:Record<string,string|undefined>={...input};
  for(const [current,alias] of COLOR_ALIASES)resolved[current]=pick(input[current],input[alias]);
  for(const key of REQUIRED_COLORS)if(!isColor(resolved[key]))throw new TypeError("Invalid semantic color: "+key);
  for(const key of OPTIONAL_COLORS)if(resolved[key]!==undefined&&!isColor(resolved[key]))throw new TypeError("Invalid semantic color: "+key);
  const colors={
    ...Object.fromEntries([...REQUIRED_COLORS,...OPTIONAL_COLORS]
      .filter(k=>resolved[k]!==undefined).map(k=>[k,resolved[k]])),
    surface:resolved.surfaceRaised,foreground:resolved.text,
    muted:resolved.textMuted,background:resolved.surfaceSunken,
  } as TronTheme["colors"];
  const cardRadius=pick(theme.shape.cardRadius,theme.shape.surfaceRadius);
  const shape={controlRadius:theme.shape.controlRadius,cardRadius:cardRadius as number,
    borderWidth:theme.shape.borderWidth,surfaceRadius:cardRadius as number};
  const {connectedMs,easing}=theme.motion;
  if([shape.controlRadius,shape.cardRadius,shape.borderWidth,theme.motion.fastMs,theme.motion.standardMs,
    ...(connectedMs===undefined?[]:[connectedMs])]
    .some(n=>typeof n!=="number"||!Number.isFinite(n)||n<0))throw new RangeError("Invalid native theme metric");
  if(easing!==undefined)for(const name of EASING_NAMES)validateEasingCurve(easing[name],name);
  const {targetSize}=theme;
  if(targetSize!==undefined&&(typeof targetSize!=="number"||!Number.isFinite(targetSize)||targetSize<TRON_TARGET_SIZE))
    throw new RangeError("Invalid target size: must be a finite number of at least "+TRON_TARGET_SIZE);
  const motion:TronThemeMotion={fastMs:theme.motion.fastMs,standardMs:theme.motion.standardMs,
    ...(connectedMs===undefined?{}:{connectedMs}),
    ...(easing===undefined?{}:{easing:{standard:easing.standard,emphasized:easing.emphasized,exit:easing.exit}})};
  return {colors,shape,density:theme.density,motion,...(targetSize===undefined?{}:{targetSize})};
}

/**
 * The theme's minimum press target in layout units, or 44 when there is no
 * theme or it leaves `targetSize` out. Controls use it as their minimum width
 * and height.
 */
export function themeTargetSize(theme?:Pick<TronTheme,"targetSize">|null):number {
  return theme?.targetSize??TRON_TARGET_SIZE;
}

const EASING_NAMES=["standard","emphasized","exit"] as const;
/** Throws unless `curve` is four finite numbers with both x values in 0..1, as CSS `cubic-bezier()` requires. */
function validateEasingCurve(curve:unknown,name:string):void{
  const ok=Array.isArray(curve)&&curve.length===4&&curve.every(n=>typeof n==="number"&&Number.isFinite(n))
    &&curve[0]>=0&&curve[0]<=1&&curve[2]>=0&&curve[2]<=1;
  if(!ok)throw new RangeError("Invalid easing curve: "+name);
}

/** Default easing curves: the curves Material 3 names standard, emphasized decelerate and emphasized accelerate. */
export const TRON_EASING:TronEasing=Object.freeze({
  standard:Object.freeze([0.2,0,0,1] as const),
  emphasized:Object.freeze([0.3,0,0,1] as const),
  exit:Object.freeze([0.3,0,1,1] as const),
});
/** Default length of a connected (shared element) transition, in milliseconds. */
export const TRON_CONNECTED_MS=280;

/** Every motion value with the defaults filled in, for components and app code that animate. */
export interface TronResolvedMotion {
  readonly fastMs:number;
  readonly standardMs:number;
  readonly connectedMs:number;
  readonly easing:TronEasing;
}
/**
 * The theme's motion values, with `connectedMs` and `easing` taken from the
 * defaults when the theme leaves them out. With no theme it returns the
 * defaults (120 / 240 / 280 ms). Reduced motion is the caller's job: pair
 * this with `motionDuration` from `FocusAndA11yLayer`.
 */
export function themeMotion(theme?:Pick<TronTheme,"motion">|null):TronResolvedMotion {
  const motion=theme?.motion;
  return {
    fastMs:motion?.fastMs??120,
    standardMs:motion?.standardMs??240,
    connectedMs:motion?.connectedMs??TRON_CONNECTED_MS,
    easing:motion?.easing??TRON_EASING,
  };
}
/** A curve as a CSS easing function, e.g. `cubic-bezier(0.2, 0, 0, 1)`. */
export function cssEasing(curve:TronEasingCurve):string {
  return `cubic-bezier(${curve.join(", ")})`;
}

/** CSS custom properties for every token the theme defines. */
export function themeCssVariables(theme:TronTheme):Readonly<Record<string,string>> {
  const out:Record<string,string>={};
  for(const [key,variable] of Object.entries(TRON_THEME_TOKENS.colors)){
    const value=(theme.colors as unknown as Record<string,string|undefined>)[key];
    if(value!==undefined)out[variable]=value;
  }
  out[TRON_THEME_TOKENS.shape.controlRadius]=theme.shape.controlRadius+"px";
  out[TRON_THEME_TOKENS.shape.cardRadius]=theme.shape.cardRadius+"px";
  return Object.freeze(out);
}

/**
 * The `--expo-ui-*` variables that @expo/ui's universal Switch, Checkbox and
 * TextInput read on web, and the Tron color key each one takes
 * (docs/THEME_TOKENS.md, "Expo UI universal components on web"). The
 * universal BottomSheet reads none of them.
 */
export const EXPO_UI_TOKEN_MAP=Object.freeze({
  "--expo-ui-background":"surfaceSunken",
  "--expo-ui-foreground":"text",
  "--expo-ui-gray-200":"border",
  "--expo-ui-gray-300":"textMuted",
  "--expo-ui-gray-500":"textMuted",
  "--expo-ui-gray-900":"text",
  "--expo-ui-primary-500":"primary",
} as const satisfies Record<`--expo-ui-${string}`,keyof TronThemeColors>);

/**
 * CSS custom properties that theme @expo/ui's universal web components with
 * a validated theme's own colors, for a host element or a stylesheet that
 * NYC-Tron components do not already cover.
 */
export function expoUiCssVariables(theme:TronTheme):Readonly<Record<string,string>> {
  const out:Record<string,string>={};
  for(const [variable,key] of Object.entries(EXPO_UI_TOKEN_MAP))out[variable]=theme.colors[key];
  return Object.freeze(out);
}

/**
 * Partial changes for {@linkcode createTronTheme}. Each group is merged into
 * the base one key at a time; an `undefined` value leaves the base value.
 */
export interface TronThemeOverrides {
  readonly colors?:Partial<TronThemeColors>&Partial<TronThemeColorAliases>;
  readonly shape?:Partial<TronThemeShape>;
  readonly density?:TronTheme["density"];
  readonly motion?:Partial<TronThemeMotion>;
  readonly targetSize?:number;
}

function definedEntries<T extends object>(value:T|undefined):Record<string,unknown> {
  return Object.fromEntries(Object.entries(value??{}).filter(([,v])=>v!==undefined));
}

/**
 * Deep-merges `overrides` into `base` (a validated theme or theme input) and
 * validates the result, so `createTronTheme(tronLightTheme,{colors:{primary:"#7c3aed"}})`
 * changes one token and keeps the rest. A deprecated alias in `overrides`
 * (`foreground`, `surfaceRadius`, ...) overrides its current key unless the
 * current key is also given. Throws like {@linkcode validateTheme} when the
 * merged theme is invalid.
 */
export function createTronTheme(base:TronTheme|TronThemeInput,overrides:TronThemeOverrides={}):TronTheme {
  const colorChanges=definedEntries(overrides.colors);
  for(const [current,alias] of COLOR_ALIASES){
    if(colorChanges[alias]!==undefined&&colorChanges[current]===undefined)colorChanges[current]=colorChanges[alias];
  }
  const shapeChanges=definedEntries(overrides.shape);
  if(shapeChanges.surfaceRadius!==undefined&&shapeChanges.cardRadius===undefined)shapeChanges.cardRadius=shapeChanges.surfaceRadius;
  return validateTheme({
    colors:{...base.colors,...colorChanges},
    shape:{...base.shape,...shapeChanges} as TronThemeInput["shape"],
    density:overrides.density??base.density,
    motion:{...base.motion,...definedEntries(overrides.motion)} as TronTheme["motion"],
    ...((overrides.targetSize??base.targetSize)===undefined?{}:{targetSize:overrides.targetSize??base.targetSize}),
  });
}

/** Physical facts about a screen, for sizing touch targets in millimetres. */
export interface TronDeviceProfile {
  /** Physical pixels per inch of the panel. */
  readonly ppi:number;
  /** Physical pixels per layout unit (React Native `PixelRatio.get()`). */
  readonly pixelRatio:number;
}
export interface TronTargetSizeOptions {
  /** Smallest target in layout units. @default 44 */
  readonly minUnits?:number;
  /** Smallest target in millimetres on the glass. @default 7 */
  readonly minMillimetres?:number;
  /** The result is rounded up to a multiple of this, in layout units. @default 4 */
  readonly grid?:number;
}
/**
 * Minimum touch target in layout units: the larger of `minUnits` (44) and
 * `minMillimetres` (7 mm) on this panel, rounded to the nearest unit and
 * then up to `grid`. 44 units is about 7 mm only on a 160 dpi baseline; on a
 * denser panel shown at a pixel ratio of 1 it is smaller. On a 277.8 ppi
 * panel at ratio 1, 44 units is 4.5 mm, so this returns 80 (7.3 mm). On a
 * 160 dpi baseline it returns 44.
 */
export function minTargetSize(profile:TronDeviceProfile,options:TronTargetSizeOptions={}):number {
  const {ppi,pixelRatio}=profile;
  const {minUnits=44,minMillimetres=7,grid=4}=options;
  for(const [name,value] of [["ppi",ppi],["pixelRatio",pixelRatio],["grid",grid]] as const)
    if(typeof value!=="number"||!Number.isFinite(value)||value<=0)throw new RangeError("Invalid target size input: "+name);
  for(const [name,value] of [["minUnits",minUnits],["minMillimetres",minMillimetres]] as const)
    if(typeof value!=="number"||!Number.isFinite(value)||value<0)throw new RangeError("Invalid target size input: "+name);
  const physical=Math.round(minMillimetres/25.4*ppi/pixelRatio);
  return Math.ceil(Math.max(minUnits,physical)/grid)*grid;
}

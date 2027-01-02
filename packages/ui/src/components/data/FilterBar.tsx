/*
 * Adapted from Universal Spatial Starter packages/ui/FilterBar.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron draws the chip with its own tokens and close glyph, names the
 * group, and takes localized labels. Filter state stays with the app.
 * ToggleChip (2026-12-25) is NYC-Tron's own: an on/off filter with a drawn
 * check mark.
 */
import type {ReactNode} from "react";
import {Platform,Pressable,Text,View} from "react-native";
import {Button} from "../Button.tsx";
import {CheckGlyph,CloseGlyph} from "../feedback/glyphs.tsx";
import {isModified,webKey} from "../forms/choice-keys.ts";
import {isKeyboardPress,keyRepeat,toggleKeyAction} from "../forms/toggle-model.ts";
import {webToggleProps} from "../forms/toggle-a11y.ts";
import {accessibilityStateForRole} from "../web-aria-state.ts";
import {joinClasses} from "../styles.ts";

export interface FilterChipProps {
  /** The filter's name, e.g. "Status". */
  label:string;
  /** The applied value, e.g. "Pending". The chip reads "Status: Pending". */
  value:string;
  onRemove:()=>void;
  /** Accessible name of the remove control. @default `Remove filter ${label}: ${value}` */
  removeLabel?:string;
  disabled?:boolean;
  className?:string;
  testID?:string;
}

/** An applied filter with a remove control. The chip itself is static text. */
export function FilterChip({label,value,onRemove,removeLabel,disabled=false,className,testID}:FilterChipProps){
  const text=`${label}: ${value}`;
  const name=removeLabel??`Remove filter ${text}`;
  return (
    <View role="listitem" testID={testID}
      {...{className:joinClasses("flex-row items-center gap-1 rounded-control border border-border bg-surface-raised pl-3",disabled&&"opacity-50",className)}}>
      <Text numberOfLines={1} {...{className:"text-sm text-text"}}>{text}</Text>
      <Pressable accessibilityRole="button" aria-label={name} accessibilityLabel={name} disabled={disabled}
        accessibilityState={{disabled}} aria-disabled={disabled} onPress={onRemove}
        style={{minWidth:44,minHeight:44}}
        {...{className:"items-center justify-center rounded-control hover:bg-surface-sunken focus-visible:ring-2 focus-visible:ring-focus"}}>
        <CloseGlyph/>
      </Pressable>
    </View>
  );
}

export interface ToggleChipProps {
  /** Visible label and accessible name, e.g. "Videos". */
  label:string;
  /** Whether the filter is on. */
  selected:boolean;
  /** Called with the new value when the chip is pressed. */
  onSelectedChange:(selected:boolean)=>void;
  disabled?:boolean;
  className?:string;
  testID?:string;
}

// Key handlers are attached on web and on the Qt hosts (QNX, Marathon). The
// Qt host forwards key events to text inputs and native Qt controls, not to
// plain views, so a QNX app drives the chip by press or through a focus scope.
const keyHost=Platform.OS==="web"||String(Platform.OS)==="qnx"||String(Platform.OS)==="marathon";

/**
 * An on/off filter, such as a media type in a search bar. It is a toggle
 * button: `aria-pressed` on web, the `togglebutton` role and `checked` state
 * on native. Selection shows as a check mark and the primary fill, so color
 * is never the only signal, and the target is at least 44pt. On web, Space
 * and Enter toggle it. Put a row of them in a view with `role="group"` and
 * a name ("Show"); `FilterBar` is for applied filters with a remove control.
 */
export function ToggleChip({label,selected,onSelectedChange,disabled=false,className,testID}:ToggleChipProps){
  if(!label.trim())throw new TypeError("ToggleChip needs a label");
  const toggle=()=>{if(!disabled)onSelectedChange(!selected);};
  const onKeyDown=(event:unknown)=>{
    const k=webKey(event);
    if(isModified(k))return;
    // A toggle button acts on Space and Enter, like a switch.
    const act=toggleKeyAction(k.key,"switch",keyRepeat(event));
    if(!act)return;
    k.preventDefault();
    if(act==="activate")toggle();
  };
  return (
    <Pressable accessibilityRole="togglebutton" {...webToggleProps(selected)}
      aria-label={label} accessibilityLabel={label} testID={testID}
      // Web reads the toggle state from aria-pressed; aria-checked is not
      // allowed on a button, so web drops checked and native keeps it.
      accessibilityState={accessibilityStateForRole("button",{checked:selected,disabled})} aria-disabled={disabled} disabled={disabled}
      {...(keyHost?{onKeyDown}:{})}
      // RN Web also presses on the Enter/Space keyup; onKeyDown already toggled.
      onPress={event=>{if(keyHost&&isKeyboardPress(event))return;toggle();}}
      style={{minHeight:44,minWidth:44}}
      {...{className:joinClasses("flex-row items-center justify-center gap-1.5 rounded-control border px-3",
        "focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none",
        selected?"border-primary bg-primary":"border-border bg-surface-raised hover:bg-surface-sunken",
        disabled&&"opacity-50",className)}}>
      {selected?<CheckGlyph className="border-on-primary"/>:null}
      <Text numberOfLines={1} {...{className:joinClasses("text-sm font-medium",selected?"text-on-primary":"text-text")}}>{label}</Text>
    </Pressable>
  );
}

export interface FilterBarLabels {
  /** Group name. @default "Filters" */
  group?:string;
  /** @default "Add filter" */
  addFilter?:string;
  /** @default "Clear all" */
  clearAll?:string;
}

export interface FilterBarProps {
  /** FilterChip elements for the applied filters. */
  children?:ReactNode;
  /** Shows "Add filter"; the app opens its own menu or sheet. */
  onAddFilter?:()=>void;
  /** Shows "Clear all" while at least one filter is applied. */
  onClearAll?:()=>void;
  /** Number of applied filters, so "Clear all" hides when there is nothing to clear. */
  count?:number;
  labels?:FilterBarLabels;
  disabled?:boolean;
  className?:string;
  testID?:string;
}

/**
 * The applied filters as a wrapping list of removable chips, plus optional
 * "Add filter" and "Clear all" actions. Rows wrap; the bar never scrolls
 * sideways.
 */
export function FilterBar({children,onAddFilter,onClearAll,count,labels,disabled=false,className,testID}:FilterBarProps){
  const group=labels?.group??"Filters";
  return (
    <View role="group" aria-label={group} testID={testID}
      {...{className:joinClasses("w-full flex-row flex-wrap items-center gap-2",className)}}>
      <View role="list" aria-label={group} {...{className:"flex-row flex-wrap items-center gap-2"}}>{children}</View>
      {onAddFilter?<Button title={labels?.addFilter??"Add filter"} variant="ghost" size="sm" disabled={disabled} onPress={onAddFilter}/>:null}
      {onClearAll&&count!==0?<Button title={labels?.clearAll??"Clear all"} variant="ghost" size="sm" disabled={disabled} onPress={onClearAll}/>:null}
    </View>
  );
}

/*
 * Adapted from Universal Spatial Starter packages/ui/FilterBar.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron draws the chip with its own tokens and close glyph, names the
 * group, and takes localized labels. Filter state stays with the app.
 */
import type {ReactNode} from "react";
import {Pressable,Text,View} from "react-native";
import {Button} from "../Button.tsx";
import {CloseGlyph} from "../feedback/glyphs.tsx";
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

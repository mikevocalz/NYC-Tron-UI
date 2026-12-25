/*
 * Behaviour adapted from NYC-MON packages/ui/BottomSheet.tsx (MIT),
 * mikevocalz/nyc-mon commit 5ed8cf8322c685c86dbe03f4ac7b801255d1b907.
 * Copyright (c) 2025 Gursel Cakar, MIT. Notices: THIRD_PARTY_NOTICES.md.
 * Modified for NYC-Tron UI (2026-11): Tron token classes instead of the
 * NYC-MON night facade, controlled `open` / `onOpenChange`, app-set snap
 * points and `dismissible`.
 */
import type {ComponentRef,ReactNode,Ref} from "react";
import type {StyleProp,View,ViewStyle} from "react-native";
import type {SheetSnapPoint} from "./sheet-model.ts";
import type {ReturnFocusTarget} from "./return-focus.ts";
export type {SheetSnapPoint} from "./sheet-model.ts";

/** Commands are available even while the content View is unmounted. */
export interface SheetController {
  /** Requests opening at the given snap point. Defaults to the first point or content height. */
  present(index?:number): boolean;
  /** Requests an explicit dismissal, even when system dismissal is disabled. */
  dismiss(): boolean;
  /** Selects an existing snap point while open. Returns false if closed or the index is invalid. */
  snapToIndex(index:number): boolean;
}

/** The app can control visibility with `open`, or omit it and use the controller. */
export interface SheetProps {
  /** The content root inside the sheet. */
  ref?:Ref<ComponentRef<typeof View>>;
  /** Presentation controller, separate from the content View ref. */
  controllerRef?:Ref<SheetController>;
  open?:boolean;
  /** Initial visibility when `open` is omitted. */
  defaultOpen?:boolean;
  /** Requests visibility changes, including commands. A supplied `open` remains authoritative. */
  onOpenChange?:(open:boolean)=>void;
  /** The sheet's heading and its accessible name. Required. */
  title:string;
  children?:ReactNode;
  /**
   * Heights the sheet can rest at, dragged between with the grabber. Omit to
   * size the sheet to its content. Indices follow this array's order. Android
   * maps points to Material 3's partial and expanded states.
   */
  snapPoints?:readonly SheetSnapPoint[];
  /**
   * Swipe-down, the backdrop, Escape and the Android back button close the
   * sheet. When `false` explicit dismissal still works, and the grabber is
   * hidden. @default true
   */
  dismissible?:boolean;
  /**
   * The control that opened this overlay. When it closes, keyboard focus and
   * the screen reader go back to it wherever the kit overlay draws off the
   * web: QNX and Marathon, which have no DOM focus history, and the kit
   * fallback on iOS and Android. The web restores the element focused before
   * opening, and the system sheets and alerts restore focus themselves.
   */
  returnFocusRef?:ReturnFocusTarget;
  /** Accessible name of the close button, in the app's language. Required. */
  closeLabel:string;
  /** Glyph for the close button. Defaults to a drawn cross in `text` color. */
  closeIcon?:ReactNode;
  /** Expo UI: color scheme of the native sheet. Omit to follow the system. */
  colorScheme?:"light"|"dark";
  /** Omit the built-in ScrollView when a list or another scrollable child owns scrolling. Use snap points to bound a virtualized list. */
  bodyMode?:"scroll"|"custom";
  /** Accessible name of the web height control. @default "Sheet height" */
  snapLabel?:string;
  testID?:string;
  /** The same content root as the View ref, className and testID. */
  style?:StyleProp<ViewStyle>;
  /** The content root (inside the platform sheet chrome). */
  className?:string;
  headerClassName?:string;
  titleClassName?:string;
  closeClassName?:string;
  /** The body around `children` (or its content container when using the built-in ScrollView). */
  bodyClassName?:string;
  /** No default visual classes on the content; layout, 44pt targets and a11y stay. */
  unstyled?:boolean;
}

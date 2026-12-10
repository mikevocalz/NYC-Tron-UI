import { Pressable, StyleSheet } from "react-native";
import { findAriaTarget } from "../expo-ui-web-model.ts";

/** The Expo web control owns the center and the keyboard input. Only fill the spare pointer area. */
export function WebToggleTarget({onPress}:{onPress:()=>void}){
  return <Pressable focusable={false} tabIndex={-1} aria-hidden
    onPress={onPress} style={StyleSheet.absoluteFill}/>;
}

export function focusWebToggle(node:unknown,selector:string):void{
  const input=findAriaTarget(node,selector) as {focus?:(options:{preventScroll:boolean})=>void}|null;
  input?.focus?.({preventScroll:true});
}

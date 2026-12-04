/*
 * Contract adapted from Universal Spatial Starter packages/ui/Collapsible.types.ts
 * and Collapsible.web.tsx (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron keeps the controlled open state and the 44pt header, keeps closed
 * content mounted, and uses the app's tokens; no GSAP or Starter preset.
 */
import {useId,type ReactNode} from "react";
import {Platform,Pressable,Text,View} from "react-native";
import {joinClasses} from "../styles.ts";

export interface CollapsibleProps {
  /** Header text and the accessible name of the toggle. */
  label:string;
  open:boolean;
  onOpenChange:(open:boolean)=>void;
  children?:ReactNode;
  disabled?:boolean;
  className?:string;
  headerClassName?:string;
  bodyClassName?:string;
  testID?:string;
}

/**
 * A disclosure: a header button that shows or hides the content below it.
 * Closed content stays mounted and leaves the layout and the accessibility
 * tree, so a form inside keeps its state.
 */
export function Collapsible({label,open,onOpenChange,children,disabled=false,className,headerClassName,bodyClassName,testID}:CollapsibleProps){
  const bodyId=useId();
  return (
    <View testID={testID} {...{className:joinClasses("gap-2",className)}}>
      <Pressable accessibilityRole="button" aria-expanded={open} accessibilityState={{expanded:open,disabled}}
        aria-disabled={disabled} disabled={disabled}
        {...(Platform.OS==="web"?{"aria-controls":bodyId}:{})}
        onPress={()=>onOpenChange(!open)}
        style={{minHeight:44,flexDirection:"row",alignItems:"center"}}
        {...{className:joinClasses("flex-row items-center gap-3 rounded-control border border-border bg-surface-raised px-3 py-2 hover:bg-surface-sunken focus-visible:ring-2 focus-visible:ring-focus",disabled&&"opacity-50",headerClassName)}}>
        <View aria-hidden importantForAccessibility="no-hide-descendants"
          // Right-pointing when closed, down when open. Borders survive forced colors.
          style={{width:8,height:8,borderTopWidth:2,borderRightWidth:2,transform:[{rotate:open?"135deg":"45deg"}]}}
          {...{className:"border-text-muted motion-reduce:transition-none"}}/>
        <Text {...{className:"flex-1 text-base font-medium text-text"}}>{label}</Text>
      </Pressable>
      <View nativeID={bodyId} {...(Platform.OS==="web"?{id:bodyId}:{})}
        aria-hidden={!open} accessibilityElementsHidden={!open} importantForAccessibility={open?"auto":"no-hide-descendants"}
        style={open?undefined:{display:"none"}}
        {...{className:joinClasses("gap-2 border-l border-border py-1 pl-4",bodyClassName)}}>
        {children}
      </View>
    </View>
  );
}

import { Host } from "@expo/ui";
import { requireOptionalNativeModule, requireNativeView } from "expo";
import type { NativeSyntheticEvent } from "react-native";
import type { NativeRailProps } from "./NativeNavigationRail.types.js";
import { resolveRailDimensions, validateNavigationItems } from "./navigation-model.js";

import { Platform } from "react-native";
export const materialRailAvailable = Platform.OS === "android" && !!requireOptionalNativeModule("NYCTronNavigation");
type SelectEvent=NativeSyntheticEvent<{id:string}>;
type NativeProps={
  destinationIds:string[];destinationLabels:string[];destinationGlyphs:string[];destinationDrawables?:string[];alignTop?:boolean;
  disabledIds:string[];selectedId:string;expanded:boolean;enabled:boolean;
  activeColor?:string;foregroundColor?:string;backgroundColor?:string;indicatorColor?:string;
  onSelect?:(event:SelectEvent)=>void;
};
const NativeView=requireNativeView<NativeProps>("NYCTronNavigation","TronNavigationRailView");
export function NativeNavigationRail({
  items,selectedId,onSelectionChange,expanded=false,enabled=true,alignTop=false,
  width,height,activeColor,foregroundColor,backgroundColor,indicatorColor,
}:NativeRailProps){
  validateNavigationItems(items,selectedId);
  const dimensions=resolveRailDimensions(expanded,width,height);
  // Let each native renderer apply alpha to its resolved theme color.
  return <Host style={dimensions}>
    <NativeView
      {...(Platform.OS==="android"?{destinationDrawables:items.map(i=>i.androidDrawable??""),alignTop}:{})}
      destinationIds={items.map(i=>i.id)}
      destinationLabels={items.map(i=>i.label)}
      destinationGlyphs={items.map(i=>i.glyph??"")}
      disabledIds={items.filter(i=>i.disabled).map(i=>i.id)}
      selectedId={selectedId??""} expanded={expanded} enabled={enabled}
      {...(activeColor?{activeColor}:{})}
      {...(foregroundColor?{foregroundColor}:{})}
      {...(backgroundColor?{backgroundColor}:{})}
      {...(indicatorColor?{indicatorColor}:{})}
      onSelect={e=>{
        const id=e.nativeEvent.id;
        if(!enabled||id===selectedId)return;
        const item=items.find(candidate=>candidate.id===id);
        if(item&&!item.disabled)onSelectionChange(id);
      }}
    />
  </Host>;
}

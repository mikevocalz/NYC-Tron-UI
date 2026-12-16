import {Platform, Text, View} from "react-native";
import {Host} from "@expo/ui";
import {Gauge} from "@expo/ui/swift-ui";
import {gaugeStyle,tint} from "@expo/ui/swift-ui/modifiers";
import {CircularProgressIndicator} from "@expo/ui/jetpack-compose";
import {joinClasses} from "../styles.ts";
import {CircularProgress as KitCircularProgress} from "./CircularProgress.kit.tsx";
import {circularProgressModel,type CircularProgressProps} from "./CircularProgress.types.ts";
export type {CircularProgressProps} from "./CircularProgress.types.ts";

/** Determinate native indicator; a single accessible value labels the visible gauge. */
export function CircularProgress(props:CircularProgressProps) {
  if(Platform.OS!=="ios"&&Platform.OS!=="android")return <KitCircularProgress {...props}/>;
  const {label,color,testID,className,style}=props;
  const {fraction,accessibilityValue}=circularProgressModel(props);
  return <View testID={testID} accessibilityRole="progressbar" accessible
    accessibilityLabel={label} accessibilityValue={accessibilityValue}
    style={style} {...{className:joinClasses("flex-row items-center gap-3",className)}}>
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Host matchContents={{horizontal:true,vertical:true}}>
        {Platform.OS==="android"
          ? <CircularProgressIndicator progress={fraction} color={color}/>
          : <Gauge value={fraction} modifiers={[gaugeStyle("circularCapacity"),...(color===undefined?[]:[tint(color)])]}/>}
      </Host>
    </View>
    <Text aria-hidden accessibilityElementsHidden {...{className:"text-sm font-semibold text-text"}}>
      {label}: {accessibilityValue.text}
    </Text>
  </View>;
}

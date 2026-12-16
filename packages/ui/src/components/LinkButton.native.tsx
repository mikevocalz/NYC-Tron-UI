import {Linking,Pressable,Text as RNText,type GestureResponderEvent} from "react-native";
import type {LinkProps,SemanticTextProps} from "./html/types.ts";
import {LinkButtonBody,type LinkButtonProps} from "./LinkButton.shared.tsx";
export type {LinkButtonProps,LinkButtonVariant} from "./LinkButton.shared.tsx";

const EXTERNAL=/^(?:https?:|mailto:|tel:)/i;

// A pressable host keeps Button's padding, border and 44pt target, which an
// RN Text link cannot draw reliably. Same href rules as the semantic Link.
function NativeLink({href,onPress,children,className,style,testID,"aria-label":ariaLabel}:LinkProps){
  const external=href!==undefined&&EXTERNAL.test(href);
  const press=onPress??(external?(_event:GestureResponderEvent)=>{Linking.openURL(href!).catch(()=>{});}:undefined);
  return <Pressable role="link" accessibilityRole="link" aria-label={ariaLabel} testID={testID}
    disabled={!press} onPress={press} style={style as object} {...{className}}>{children}</Pressable>;
}
function NativeText({className,style,children}:SemanticTextProps){
  return <RNText style={style} {...{className}}>{children}</RNText>;
}

/** Native: a pressable with role link that opens external hrefs through `Linking` or runs `onPress`. */
export function LinkButton(props:LinkButtonProps){
  return <LinkButtonBody {...props} Link={NativeLink} Text={NativeText}/>;
}

/*
 * Adapted from Universal Spatial Starter packages/ui/MaskedValue.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron uses its own Button and tokens, names the value, and takes
 * localized labels. Revealing stays an app decision.
 */
import {Text,View} from "react-native";
import {Button} from "../Button.tsx";
import {joinClasses} from "../styles.ts";

export interface MaskedValueProps {
  /** What the value is, e.g. "Card number". Used in the accessible names. */
  label:string;
  /** The mask the server sent, e.g. "•••• 4242". Shown while `revealedValue` is undefined. */
  mask:string;
  /**
   * The unmasked value, once the app has confirmed the request (reason,
   * permission, re-authentication). Undefined means masked; the component
   * never holds the real value while masked.
   */
  revealedValue?:string;
  /** Show was pressed. The app decides whether and how to reveal. */
  onRevealRequest:()=>void;
  /** Hide was pressed. The app clears `revealedValue`. */
  onHide:()=>void;
  /** @default "Show" */
  showLabel?:string;
  /** @default "Hide" */
  hideLabel?:string;
  className?:string;
  testID?:string;
}

/** A sensitive value shown as the server's mask until the app reveals it. */
export function MaskedValue({
  label,mask,revealedValue,onRevealRequest,onHide,showLabel="Show",hideLabel="Hide",className,testID,
}:MaskedValueProps){
  const revealed=revealedValue!==undefined;
  const shown=revealed?revealedValue:mask;
  const action=`${revealed?hideLabel:showLabel} ${label}`;
  return (
    <View testID={testID} {...{className:joinClasses("flex-row flex-wrap items-center gap-3",className)}}>
      <Text accessibilityLabel={`${label}: ${shown}`} aria-label={`${label}: ${shown}`} selectable={revealed}
        {...{className:"min-w-0 flex-1 text-base text-text"}}>{shown}</Text>
      <Button title={revealed?hideLabel:showLabel} accessibilityLabel={action} aria-label={action} variant="ghost" size="sm"
        onPress={revealed?onHide:onRevealRequest}/>
    </View>
  );
}

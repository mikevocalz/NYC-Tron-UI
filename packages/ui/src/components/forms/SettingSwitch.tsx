import {Platform,Pressable,Text,View} from "react-native";
import {joinClasses} from "../styles.ts";
import {isModified,webKey} from "./choice-keys.ts";
import {isKeyboardPress,keyRepeat,requireName,toggleKeyAction} from "./toggle-model.ts";

/** Props for {@linkcode SettingSwitch}. */
export interface SettingSwitchProps {
  /** Visible label and accessible name, e.g. "Match case". */
  label:string;
  on:boolean;
  onChange:(on:boolean)=>void;
  /** @default false */
  disabled?:boolean;
  /** Draws the token recipe. Pass false when the app supplies its own look. @default true */
  styled?:boolean;
  /** Spoken after the label, e.g. what the setting changes. */
  hint?:string|undefined;
  testID?:string;
}

// Key handlers are attached on web and on the Qt hosts (QNX, Marathon), the
// same hosts Toast and Sheet listen on. Today the Qt host forwards key events
// to text inputs and native Qt controls, not to plain views, so a QNX app
// drives this row through a focus scope or by pressing it.
const keyHost=Platform.OS==="web"||String(Platform.OS)==="qnx"||String(Platform.OS)==="marathon";

/**
 * Labeled on/off row for settings panels: a 44pt row with the label on the
 * start side and the track on the end side (mirrored in RTL). On web, Space
 * and Enter toggle it and a held key toggles once; the same handler is
 * attached on QNX and Marathon for hosts that forward keys to views. For a row inside a `ListItem`, or a switch that
 * follows the theme's motion, use `Switch` from `forms/Switch`.
 */
export function SettingSwitch({label,on,onChange,disabled=false,styled=true,hint,testID}:SettingSwitchProps){
  const name=requireName("SettingSwitch",label,undefined);
  const toggle=()=>{if(!disabled)onChange(!on);};
  const onKeyDown=(event:unknown)=>{
    const k=webKey(event);
    if(isModified(k))return;
    const act=toggleKeyAction(k.key,"switch",keyRepeat(event));
    if(!act)return;
    k.preventDefault();
    if(act==="activate")toggle();
  };
  return <Pressable role="switch" aria-checked={on} accessibilityRole="switch" accessibilityState={{checked:on,disabled}}
    aria-label={name} accessibilityLabel={name} accessibilityHint={hint} disabled={disabled} testID={testID}
    {...(keyHost?{onKeyDown}:{})}
    // RN Web also presses on the Enter/Space keyup; onKeyDown already toggled.
    onPress={event=>{if(keyHost&&isKeyboardPress(event))return;toggle();}}
    {...{className:joinClasses(styled&&"rounded-control focus-visible:ring-2 focus-visible:ring-focus")}}
    style={{minHeight:44,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,paddingHorizontal:4,opacity:disabled?0.5:1}}>
    <Text {...{className:joinClasses(styled&&"text-text text-sm")}} style={{flexShrink:1}}>{label}</Text>
    <View pointerEvents="none" {...{className:joinClasses(styled&&"border",styled&&(on?"bg-primary border-primary":"bg-surface-sunken border-border"))}}
      style={{width:40,height:24,borderRadius:12,padding:2,justifyContent:"center",alignItems:on?"flex-end":"flex-start"}}>
      <View {...{className:joinClasses(styled&&(on?"bg-on-primary":"bg-text-muted"))}} style={{width:18,height:18,borderRadius:9}}/>
    </View>
  </Pressable>;
}

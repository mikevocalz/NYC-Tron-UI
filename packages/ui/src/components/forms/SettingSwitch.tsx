import {Switch} from "./Switch.kit.tsx";

/** Props for {@linkcode SettingSwitch}. They map onto `Switch` props. */
export interface SettingSwitchProps {
  /** Visible name at the start of the row. Maps to `Switch` `label`. */
  label:string;
  /** Maps to `Switch` `value`. */
  on:boolean;
  /** Maps to `Switch` `onValueChange`. */
  onChange:(on:boolean)=>void;
  /** @default false */
  disabled?:boolean;
  /** `false` maps to `Switch` `unstyled`. @default true */
  styled?:boolean;
  /** Maps to `accessibilityHint`. */
  hint?:string|undefined;
  testID?:string;
}

/**
 * Labeled on/off row shared by settings panels: a row at least the theme's
 * `targetSize` tall (44pt without a provider) with the label on
 * the start side and the track on the end side (mirrored in RTL).
 *
 * It renders `Switch` through its portable kit implementation on every host,
 * so this subpath never loads Expo UI and keeps working on QNX and Marathon.
 * Role, checked state, Space/Enter on web, QNX and Marathon, a blank-label
 * check and reduced motion come from `Switch`.
 *
 * @deprecated Use `Switch` from `@nyc-tron/ui/components/forms/Switch`
 * (`on` -> `value`, `onChange` -> `onValueChange`, `styled={false}` ->
 * `unstyled`, `hint` -> `accessibilityHint`). `Switch` also uses the native
 * SwiftUI and Compose controls on iOS and Android.
 */
export function SettingSwitch({label,on,onChange,disabled=false,styled=true,hint,testID}:SettingSwitchProps){
  return <Switch label={label} value={on} onValueChange={onChange} disabled={disabled} unstyled={!styled}
    accessibilityHint={hint} testID={testID} style={{paddingHorizontal:4}}/>;
}

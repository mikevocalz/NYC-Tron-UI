import { Host, Picker } from "@expo/ui";
import { Text, View } from "react-native";
import { Select } from "@nyc-tron/ui/components/Select";
import {
  dropdownOptionLabel, dropdownOptions, joinDropdownClasses, validateDropdownOptions, type NativeDropdownProps,
} from "./NativeDropdown.types.ts";
export type {
  NativeDropdownProps, NativeDropdownOption, NativeDropdownGroup,
  NativeDropdownBaseProps, NativeDropdownOptionsChoice, NativeDropdownGroupsChoice,
} from "./NativeDropdown.types.ts";
export { validateDropdownOptions, dropdownOptions, dropdownOptionLabel } from "./NativeDropdown.types.ts";

/**
 * Web (and default) presentation.
 *
 * Flat `options`: Expo's universal Picker, which renders a native <select>.
 * The visible caption names a role="group" wrapper, and the same label goes
 * to the select through Picker's `accessibilityLabel`, so the control itself
 * has a name (WCAG 4.1.2), not just its group. A role="button"
 * wrapper is avoided on purpose: it would swallow the select's keyboard and
 * option semantics.
 *
 * `groups`: the universal Picker cannot render <optgroup>, so headed groups
 * use the kit's token-styled Select, an APG select-only combobox whose list
 * is a grouped listbox (each group named by its heading). It takes the same
 * label, value and change contract.
 *
 * iOS and Android use NativeDropdown.native.tsx, which labels the platform
 * picker itself. A disabled option also uses the token Select.
 *
 * @deprecated Use `Select` from `@nyc-tron/expo-controls/Select`, the one
 * dropdown contract: the same `label`, `value`, `onValueChange`, `options` and
 * `groups`, plus `description` and `error`. On iOS and Android it renders the
 * platform picker; elsewhere the token-styled Select.
 */
export function NativeDropdown(props:NativeDropdownProps){
  const {
    label,value,onValueChange,disabled=false,appearance="menu",colorScheme,
    className,labelClassName,testID,style,options:_options,groups,...rest
  }=props;
  const options=dropdownOptions(props);
  validateDropdownOptions(value,options);
  if(groups!==undefined)return <Select {...rest} style={style} className={className} label={label} value={value}
    groups={groups} disabled={disabled} testID={testID} onValueChange={onValueChange}/>;
  if(options.some(option=>option.disabled))return <Select {...rest} style={style} className={className} label={label} value={value}
    options={options} disabled={disabled} testID={testID} onValueChange={onValueChange}/>;
  return <View {...rest} style={style} role="group" aria-label={label}
    {...{className:joinDropdownClasses("w-full min-w-0 gap-1",className)}}>
    <Text aria-hidden {...{className:joinDropdownClasses("text-sm text-text",labelClassName)}}>{label}</Text>
    <Host colorScheme={colorScheme} matchContents={{vertical:true}} style={{width:"100%"}}>
      <Picker selectedValue={value} appearance={appearance} accessibilityLabel={label}
        onValueChange={next=>{if(!disabled && next!==value)onValueChange(next);}}
        enabled={!disabled && options.length>0} testID={testID}>
        {options.map(option=><Picker.Item key={option.value} label={dropdownOptionLabel(option)} value={option.value}/>)}
      </Picker>
    </Host>
  </View>;
}

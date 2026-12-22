import { Text, View } from "react-native";
import { Select as TokenSelect, selectOptions, type SelectProps } from "@nyc-tron/ui/components/Select";
import { NativeDropdown } from "./NativeDropdown.native.tsx";
export type { SelectProps, SelectOption, SelectGroup } from "@nyc-tron/ui/components/Select";

/**
 * iOS and Android: the `@nyc-tron/ui` Select contract rendered as the
 * platform picker (SwiftUI Picker / Material exposed dropdown) through
 * NativeDropdown.
 *
 * Keep the token-styled combobox for states and style overrides the
 * platform pickers cannot express:
 *  - `value` matches no option (a placeholder state). SwiftUI's Picker needs
 *    a selection that exists, and NativeDropdown rejects an undeclared value.
 *  - a disabled option other than the current one. The SwiftUI picker
 *    bridge does not support disabled rows, so keep choices visible and
 *    unavailable in the same way on both hosts.
 *  - custom trigger styles or unstyled presentation.
 */
export function Select(props:SelectProps){
  const {
    label,value,onValueChange,disabled,description,error,hint,errorText:errorTextProp,testID,className,labelClassName,
    groups,options:_options,placeholder:_placeholder,unstyled,triggerClassName,
    accessibilityHint,accessibilityLabel,"aria-label":ariaLabel,...layout
  }=props;
  const options=selectOptions(props);
  const declared=options.some(o=>o.value===value);
  const lockedRow=options.some(o=>o.disabled&&o.value!==value);
  if(!declared||lockedRow||unstyled||triggerClassName!==undefined)return <TokenSelect {...props}/>;
  // The canonical names win over the deprecated hint and errorText.
  const errorText=error??errorTextProp;
  const message=errorText??description??hint;
  const pickerLabel=ariaLabel??accessibilityLabel;
  const pickerHint=[accessibilityHint,message].filter((part,index,parts)=>part&&parts.indexOf(part)===index).join(". ")||undefined;
  return <View {...layout} {...{className:["w-full min-w-0 gap-1",className].filter(Boolean).join(" ")}}>
    {groups===undefined
      ? <NativeDropdown label={label} value={value} disabled={disabled} testID={testID} labelClassName={labelClassName}
          accessibilityLabel={pickerLabel} accessibilityHint={pickerHint}
          options={options.map(o=>({value:o.value,label:o.label??o.value}))}
          onValueChange={onValueChange}/>
      : <NativeDropdown label={label} value={value} disabled={disabled} testID={testID} labelClassName={labelClassName}
          accessibilityLabel={pickerLabel} accessibilityHint={pickerHint}
          groups={groups.map(g=>({heading:g.heading,options:g.options.map(o=>({value:o.value,label:o.label??o.value}))}))}
          onValueChange={onValueChange}/>}
    {message?<Text
      {...(errorText?{accessibilityRole:"alert" as const,accessibilityLiveRegion:"polite" as const}:{})}
      {...{className:errorText?"text-sm text-danger":"text-sm text-text-muted"}}>{message}</Text>:null}
  </View>;
}

import type { ComponentRef, ReactNode, Ref } from 'react';
import { Platform, TextInput, Text, View, type TextInputProps } from 'react-native';
import { joinClasses } from './styles.ts';
/** NYC-Tron semantic native text input. App colors/radii are theme-owned. */
export interface TextFieldProps extends TextInputProps {
  id: string;
  label: string;
  helperText?: string;
  errorText?: string;
  startAdornment?: ReactNode;
  /** Applied to the TextInput, alongside style and testID. */
  className?: string;
  inputClassName?: string;
  labelClassName?: string;
  /** No default visual classes: the app supplies the full recipe. */
  unstyled?: boolean;
  /** Forwarded to the TextInput (React 19 ref-as-prop), for focus management. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}
export function TextField({
 id,label,helperText,errorText,startAdornment,className,inputClassName,
 labelClassName,editable=true,unstyled=false,...props
}:TextFieldProps) {
 const styled=!unstyled;
 const callerLabel=props['aria-label']??props.accessibilityLabel;
 // A generated label reference would take precedence over the caller's name.
 const labelledBy=props['aria-labelledby']??props.accessibilityLabelledBy??(callerLabel==null?id+'-label':undefined);
 const web=Platform.OS==='web';
 const hintID=web&&props.accessibilityHint?id+'-hint':undefined;
 const callerDescription=web&&'aria-describedby' in props&&typeof props['aria-describedby']==='string'
   ?props['aria-describedby'].trim().split(/\s+/):[];
 // Preserve caller descriptions and keep a visible validation error associated.
 const descriptionID=errorText||(!hintID&&helperText)?id+'-description':undefined;
 const descriptionIDs=web?[...new Set([...callerDescription,hintID,descriptionID].filter(Boolean))].join(' '):undefined;
 return (
  <View {...{className:'gap-2'}}>
   <Text nativeID={id+'-label'} {...{className:joinClasses(styled&&'text-sm font-semibold text-text',labelClassName)}}>
    {label}
   </Text>
   {/* One border color at a time: border-border and border-danger together
       resolve by stylesheet order, not by intent. */}
   <View {...{className:joinClasses('min-h-12 flex-row items-center gap-2',
     styled&&'rounded-control border bg-surface-sunken px-3',
     styled&&(errorText?'border-danger':'border-border'),
     styled&&!editable&&'opacity-50')}}>
    {startAdornment ?? null}
    <TextInput
     {...props}
     editable={editable}
     accessibilityLabel={callerLabel??label}
     accessibilityLabelledBy={labelledBy}
     accessibilityHint={props.accessibilityHint??errorText??helperText}
     accessibilityState={{...props.accessibilityState,disabled:!editable}}
     aria-disabled={!editable}
     {...(web ? {
       'aria-describedby': descriptionIDs||undefined,
       'aria-invalid': !!errorText,
     } : {})}
     {...{className:joinClasses('flex-1 min-h-11',styled&&'text-base text-text',className,inputClassName)}}
    />
   </View>
   {errorText ? <Text nativeID={id+'-description'} accessibilityRole="alert" accessibilityLiveRegion="polite" {...{className:joinClasses(styled&&'text-sm text-danger')}}>{errorText}</Text>
   : helperText ? <Text nativeID={id+'-description'} {...{className:joinClasses(styled&&'text-sm text-text-muted')}}>{helperText}</Text> : null}
   {hintID ? <Text nativeID={hintID} style={{display:'none'}}>{props.accessibilityHint}</Text> : null}
  </View>
 );
}

import type { ComponentRef, ReactNode, Ref } from 'react';
import { Platform, TextInput, Text, View, type TextInputProps } from 'react-native';
import { joinClasses } from './styles.ts';
import { useTargetSize } from './theme/theme-context.ts';
import { HelperText, Label } from './forms/Field.tsx';
/** NYC-Tron semantic native text input. App colors/radii are theme-owned. */
export interface TextFieldProps extends TextInputProps {
  id: string;
  label: string;
  /** Help text that stays visible under the input: a format, a limit or a consequence. */
  description?: string;
  /** What is wrong and how to fix it. Shown instead of the description and announced. */
  error?: string;
  /** @deprecated Use `description`, the name Field, Select and OptionPicker share. */
  helperText?: string;
  /** @deprecated Use `error`, the name Field, Select and OptionPicker share. */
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
/**
 * Labelled text input built on Field's `Label` and `HelperText`. The label is
 * the input's name through `aria-labelledby`; the description, or the error
 * while there is one, describes it through `aria-describedby` on web and
 * `accessibilityHint` on native.
 *
 * The error keeps TextField's own announced text (no drawn mark), so the
 * output of this stable component does not change; `Field` with
 * `HelperText tone="error"` draws the mark.
 */
export function TextField({
 id,label,description:descriptionProp,error:errorProp,helperText,errorText,startAdornment,className,inputClassName,
 labelClassName,editable=true,unstyled=false,...props
}:TextFieldProps) {
 const description=descriptionProp??helperText;
 const error=errorProp??errorText;
 const styled=!unstyled;
 const target=useTargetSize();
 const callerLabel=props['aria-label']??props.accessibilityLabel;
 // A generated label reference would take precedence over the caller's name.
 const labelledBy=props['aria-labelledby']??props.accessibilityLabelledBy??(callerLabel==null?id+'-label':undefined);
 const web=Platform.OS==='web';
 const hintID=web&&props.accessibilityHint?id+'-hint':undefined;
 const callerDescription=web&&'aria-describedby' in props&&typeof props['aria-describedby']==='string'
   ?props['aria-describedby'].trim().split(/\s+/):[];
 // Preserve caller descriptions and keep a visible validation error associated.
 const descriptionID=error||(!hintID&&description)?id+'-description':undefined;
 const descriptionIDs=web?[...new Set([...callerDescription,hintID,descriptionID].filter(Boolean))].join(' '):undefined;
 return (
  <View {...{className:'gap-2'}}>
   <Label nativeID={id+'-label'} unstyled={unstyled} className={labelClassName}>{label}</Label>
   {/* One border color at a time: border-border and border-danger together
       resolve by stylesheet order, not by intent. */}
   <View {...{className:joinClasses('min-h-12 flex-row items-center gap-2',
     styled&&'rounded-control border bg-surface-sunken px-3',
     styled&&(error?'border-danger':'border-border'),
     styled&&!editable&&'opacity-50')}}>
    {startAdornment ?? null}
    <TextInput
     {...props}
     // `min-h-11` gives 44; a larger theme target goes inline so every host applies it.
     style={target>44?[{minHeight:target},props.style]:props.style}
     editable={editable}
     accessibilityLabel={callerLabel??label}
     accessibilityLabelledBy={labelledBy}
     accessibilityHint={props.accessibilityHint??error??description}
     accessibilityState={{...props.accessibilityState,disabled:!editable}}
     aria-disabled={!editable}
     {...(web ? {
       'aria-describedby': descriptionIDs||undefined,
       'aria-invalid': !!error,
     } : {})}
     {...{className:joinClasses('flex-1 min-h-11',styled&&'text-base text-text',className,inputClassName)}}
    />
   </View>
   {error ? <Text nativeID={id+'-description'} accessibilityRole="alert" accessibilityLiveRegion="polite" {...{className:joinClasses(styled&&'text-sm text-danger')}}>{error}</Text>
   : description ? <HelperText nativeID={id+'-description'} unstyled={unstyled}>{description}</HelperText> : null}
   {hintID ? <Text nativeID={hintID} style={{display:'none'}}>{props.accessibilityHint}</Text> : null}
  </View>
 );
}

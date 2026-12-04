import {useContext} from "react";
import {Button} from "../Button.tsx";
import {FormSubmitContext} from "./form-submit-context.ts";
import type { ReactNode } from "react";
import { Linking, Text as RNText, View, type GestureResponderEvent, type Role } from "react-native";
import type {
  HeadingProps, LinkProps, SemanticBaseProps, SemanticBlockProps, SemanticTableCellProps, SemanticTableProps,
  SemanticTextProps, TableHeaderCellProps,
  SemanticFormProps, SemanticLabelProps, SemanticSubmitButtonProps,
} from "./types.ts";

export { Input } from "./Input.tsx";
export type {
  HeadingLevel, HeadingProps, InputProps, InputType, LinkProps,
  SemanticBaseProps, SemanticBlockProps, SemanticTableCellProps, SemanticTableProps, SemanticTextProps,
  TableHeaderCellProps,
  SemanticFormProps, SemanticLabelProps, SemanticSubmitButtonProps,
} from "./types.ts";

/**
 * Native fork: View and Text with the matching ARIA `role`, which RN 0.88
 * maps to the platform's accessibility traits where one exists (heading,
 * link, list). Landmarks have no iOS or Android equivalent, so `main`,
 * `banner`, `navigation` and the like are carried for parity and are silent
 * to VoiceOver and TalkBack. Roles go through `role`, never
 * `accessibilityRole`: Android's enum throws on values outside its list.
 */
function nativeProps({id,hidden,title:_title,dataSet:_dataSet,dir:_dir,lang:_lang,className,...rest}:SemanticBaseProps) {
  const props:Record<string,unknown>={};
  for(const [key,value] of Object.entries(rest)){
    if(!key.startsWith("data-"))props[key]=value;
  }
  return {
    ...props,
    nativeID:id,
    className,
    ...(hidden?{"aria-hidden":true,accessibilityElementsHidden:true,importantForAccessibility:"no-hide-descendants" as const}:{}),
  };
}
function block(role:Role|undefined,displayName:string) {
  const Block=({style,hidden,...props}:SemanticBlockProps)=>(
    <View {...nativeProps({hidden,...props})} role={role}
      style={hidden?[style,{display:"none"}]:style}/>
  );
  Block.displayName=displayName;
  return Block;
}

export const Page=block(undefined,"Page");
export const Main=block("main","Main");
export const Header=block("banner","Header");
export const Footer=block("contentinfo","Footer");
export const Section=block("region","Section");
export const Nav=block("navigation","Nav");
export const Article=block("article","Article");
export const Aside=block("complementary","Aside");

export function Text({style,hidden,...props}:SemanticTextProps) {
  return <RNText {...nativeProps({hidden,...props})} style={hidden?[style,{display:"none"}]:style}/>;
}
export function Paragraph(props:SemanticTextProps) {
  return <Text {...props}/>;
}
// RN Text has no heading level on iOS or Android; `aria-level` is carried for
// parity and only React Native Web announces it.
export function Heading({level=1,style,hidden,...props}:HeadingProps) {
  return <RNText {...nativeProps({hidden,...props})} role="heading"
    {...{"aria-level":level}} style={hidden?[style,{display:"none"}]:style}/>;
}

const EXTERNAL=/^(?:https?:|mailto:|tel:)/i;
export function Link({href,target:_target,rel:_rel,onPress,style,hidden,...props}:LinkProps) {
  const external=href!==undefined&&EXTERNAL.test(href);
  const press=onPress??(external?(_event:GestureResponderEvent)=>{Linking.openURL(href!).catch(()=>{});}:undefined);
  // A link that cannot go anywhere is plain text, never a dead control.
  return <RNText {...nativeProps({hidden,...props})} role={press?"link":undefined} onPress={press}
    style={hidden?[style,{display:"none"}]:style}/>;
}

// Table parts as Views with the table roles RN 0.88 accepts. Rows lay cells
// out side by side with equal flex; spans are web only. A bare string in a
// cell is wrapped in Text, since a View cannot hold raw text on native.
const cellText=(children:ReactNode)=>typeof children==="string"||typeof children==="number"?<RNText>{children}</RNText>:children;
export const Table=block("table","Table");
export function TableCaption(props:SemanticTableProps) {
  const {style,hidden,...rest}=props;
  return <RNText {...nativeProps({hidden,...rest})} style={hidden?[style,{display:"none"}]:style as object}/>;
}
export const TableHead=block("rowgroup","TableHead");
export const TableBody=block("rowgroup","TableBody");
export function TableRow({style,hidden,...props}:SemanticTableProps) {
  return <View {...nativeProps({hidden,...props})} role="row"
    style={[{flexDirection:"row"},style,hidden?{display:"none"}:undefined]}/>;
}
export function TableHeaderCell({scope="col",colSpan:_c,rowSpan:_r,style,hidden,children,...props}:TableHeaderCellProps) {
  return <View {...nativeProps({hidden,...props})} role={scope==="row"?"rowheader":"columnheader"}
    style={[{flex:1},style,hidden?{display:"none"}:undefined]}>{cellText(children)}</View>;
}
export function TableCell({colSpan:_c,rowSpan:_r,style,hidden,children,...props}:SemanticTableCellProps) {
  return <View {...nativeProps({hidden,...props})} role="cell"
    style={[{flex:1},style,hidden?{display:"none"}:undefined]}>{cellText(children)}</View>;
}

// Native has no browser form submission or legend-to-group association.
// Keep the visual group and use the app-supplied aria-label on the fieldset;
// FormSubmitButton invokes the closest form owner without a browser event.
export function Form({onSubmit,style,hidden,...props}:SemanticFormProps) {
  return <FormSubmitContext.Provider value={onSubmit??null}>
    <View {...nativeProps({hidden,...props})} role="form" style={hidden?[style,{display:"none"}]:style}/>
  </FormSubmitContext.Provider>;
}
export const Fieldset=block("group","Fieldset");
export const Legend=(props:SemanticTextProps)=><Text {...props}/>;
export function Label({htmlFor:_htmlFor,...props}:SemanticLabelProps) {
  return <Text {...props}/>;
}
export function FormSubmitButton({title,disabled=false,style,hidden,...props}:SemanticSubmitButtonProps) {
  const submit=useContext(FormSubmitContext);
  return <Button {...nativeProps({hidden,...props})} title={title} onPress={submit??undefined}
    disabled={disabled||!submit} style={hidden?[style,{display:"none"}]:style} unstyled/>;
}

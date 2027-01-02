import {use,useId,useMemo,useRef,useLayoutEffect,type ReactNode} from "react";
import {Pressable,Text,View,type ViewProps} from "react-native";
import {useStore} from "zustand";
import {createStore} from "zustand/vanilla";
import {joinClasses} from "../styles.ts";
// The portable kit build of Switch: this shared file also runs on QNX and
// Marathon, so it must not load Expo UI.
import {Switch} from "../forms/Switch.kit.tsx";
import {InspectorPanelContext,InspectorSectionContext} from "./inspector-context.ts";
import {matchingRowCount} from "./inspector-model.ts";

/**
 * The section's name: `label`, as on Collapsible. `title` is the deprecated
 * older name; when both are given `label` wins.
 */
export type InspectorSectionNameProps=
  | {/** Header text and the section's accessible name. */ label:string;/** @deprecated Use `label`. */ title?:string}
  | {/** Header text and the section's accessible name. */ label?:string;/** @deprecated Use `label`. */ title:string};
/**
 * Controlled disclosure state: `open` and `onOpenChange`, as on Collapsible.
 * `expanded` and `onExpandedChange` are the deprecated older names; when both
 * are given the canonical ones win. A search with matches inside shows the
 * section open without changing it.
 */
export type InspectorSectionOpenProps=
  | {open:boolean;onOpenChange:(open:boolean)=>void;
     /** @deprecated Use `open`. */ expanded?:boolean;/** @deprecated Use `onOpenChange`. */ onExpandedChange?:(expanded:boolean)=>void}
  | {open?:boolean;onOpenChange?:(open:boolean)=>void;
     /** @deprecated Use `open`. */ expanded:boolean;/** @deprecated Use `onOpenChange`. */ onExpandedChange:(expanded:boolean)=>void};
/** Props for {@linkcode InspectorSection}: base props, a name and the open state. */
export type InspectorSectionProps=InspectorSectionBaseProps&InspectorSectionNameProps&InspectorSectionOpenProps;
/** Props of {@linkcode InspectorSection} other than its name and open state. */
export interface InspectorSectionBaseProps extends Omit<ViewProps,"children"> {
  /** With `onEnabledChange`, a switch in the header turns the whole group on or off. */
  enabled?:boolean;
  onEnabledChange?:(enabled:boolean)=>void;
  /** Restores the group's defaults. The Reset button shows only while `modified` is true. */
  onReset?:()=>void;
  /** @default true when `onReset` is given */
  modified?:boolean;
  children:ReactNode;
  className?:string;
  unstyled?:boolean;
}

// Fallback for a section rendered outside an InspectorPanel: nothing registers, so nothing filters.
const EMPTY_REGISTRY=createStore(()=>({rows:{}}));

/**
 * A collapsible group of properties. Sections nest, and nested ones indent.
 * The optional switch disables every row inside (rows and their editors get
 * `disabled` through {@linkcode PropertyRow}), and Reset restores the group's
 * defaults when something in it changed. While the inspector is filtered a
 * section with no matching row hides.
 */
export function InspectorSection({
  label,title:titleProp,open:openProp,onOpenChange,expanded:expandedProp,onExpandedChange:onExpandedChangeProp,
  enabled,onEnabledChange,onReset,modified,children,className,unstyled=false,style,...rest
}:InspectorSectionProps){
  const title=label??titleProp;
  const expanded=openProp??expandedProp;
  const onExpandedChange=onOpenChange??onExpandedChangeProp;
  if(typeof title!=="string"||!title.trim()||title.length>512)throw new RangeError("Invalid inspector section title");
  if(typeof expanded!=="boolean"||typeof onExpandedChange!=="function")
    throw new TypeError("InspectorSection needs open and onOpenChange");
  const styled=!unstyled;
  const id=useId();
  const panel=use(InspectorPanelContext);
  const parent=use(InspectorSectionContext);
  const disabled=parent.disabled||enabled===false;
  const committed=useRef<{parentDisabled:boolean;expanded:boolean;enabled:typeof enabled;onExpandedChange:typeof onExpandedChange;onEnabledChange:typeof onEnabledChange;onReset:typeof onReset;modified:typeof modified}|null>(null);
  useLayoutEffect(()=>{committed.current={parentDisabled:parent.disabled,expanded,enabled,onExpandedChange,onEnabledChange,onReset,modified};});
  useLayoutEffect(()=>()=>{committed.current=null;},[]);
  const toggle=()=>{const p=committed.current;p?.onExpandedChange(!p.expanded);};
  const enable=(value:boolean)=>{const p=committed.current;if(p&&!p.parentDisabled)p.onEnabledChange?.(value);};
  const reset=()=>{const p=committed.current;if(p&&!p.parentDisabled&&(p.modified??true))p.onReset?.();};
  const path=useMemo(()=>[...parent.path,id],[parent.path,id]);
  const context=useMemo(()=>({path,disabled,depth:parent.depth+1}),[path,disabled,parent.depth]);
  const searching=!!panel?.query.trim();
  const matches=useStore(panel?.registry??EMPTY_REGISTRY,s=>matchingRowCount(s,id));
  const open=expanded||(searching&&matches>0);
  const showReset=!!onReset&&(modified??true);
  const indent=parent.depth*12;
  // A filtered-out section stays mounted (hidden) so its rows keep reporting whether they match.
  const hidden=searching&&matches===0;
  return <View {...rest} {...{role:"group",className:joinClasses(styled&&parent.depth===0&&"border-b border-border",className)}}
    accessibilityLabel={title} style={[hidden?{display:"none"}:null,style]}>
    {/* Indents are leading spacers, not paddingStart: React Native Web resolves start/end
        from I18nManager, not from the CSS direction a web app sets. */}
    <View style={{flexDirection:"row",alignItems:"center",minHeight:44,paddingHorizontal:4,gap:4}}>
      <View style={{width:4+indent}}/>
      <Pressable accessibilityRole="button" accessibilityLabel={title}
        accessibilityState={{expanded:open}} aria-expanded={open}
        onPress={toggle}
        {...{className:joinClasses("min-h-11 flex-1 flex-row items-center gap-2",styled&&"rounded-control focus-visible:ring-2 focus-visible:ring-focus")}}>
        <View pointerEvents="none" {...{className:joinClasses(styled&&"border-text-muted")}}
          style={{width:7,height:7,borderRightWidth:1.5,borderBottomWidth:1.5,transform:[{rotate:open?"45deg":"-45deg"}],marginHorizontal:4}}/>
        <Text numberOfLines={1} {...{className:joinClasses(styled&&"text-sm font-semibold",styled&&(disabled?"text-text-muted":"text-text"))}}
          style={{flexShrink:1}}>{title}</Text>
      </Pressable>
      {showReset?<Pressable accessibilityRole="button" accessibilityLabel={"Reset "+title} onPress={reset} disabled={parent.disabled}
        {...{className:joinClasses("min-h-11 min-w-11 items-center justify-center",styled&&"rounded-control px-2 focus-visible:ring-2 focus-visible:ring-focus hover:bg-surface-sunken")}}>
        <Text {...{className:joinClasses(styled&&"text-text-muted text-xs")}}>Reset</Text>
      </Pressable>:null}
      {/* Switch is a 44pt row with the switch role and checked state; its thumb
          moves by marginStart, so it mirrors in RTL. */}
      {onEnabledChange?<Switch accessibilityLabel={"Enable "+title} value={enabled!==false} disabled={parent.disabled}
        onValueChange={enable} unstyled={unstyled}/>:null}
    </View>
    <InspectorSectionContext.Provider value={context}>
      <View aria-disabled={disabled||undefined} style={{display:open?"flex":"none",opacity:disabled?0.55:1,paddingBottom:open?6:0}}>
        {children}
      </View>
    </InspectorSectionContext.Provider>
  </View>;
}

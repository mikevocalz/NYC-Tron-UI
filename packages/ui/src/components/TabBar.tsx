import { useRef, type ComponentRef, type ReactNode } from "react";
import { I18nManager, Platform, Pressable, Text, View, type ViewProps } from "react-native";
import { joinClasses } from "./styles.ts";
import { useTargetSize } from "./theme/theme-context.ts";
import { domIsRTL, isModified, nextChoiceIndex, rovingStop, webKey } from "./forms/choice-keys.ts";

/** Handed to an icon render function so the glyph can follow the active state. */
export interface TabIconState { readonly active:boolean }
export interface TabBarTab {
  key:string;
  label:string;
  /** A node, or a function of the active state. */
  icon?:ReactNode|((state:TabIconState)=>ReactNode);
  active?:boolean;
  disabled?:boolean;
  onPress?:()=>void;
  /** Link destination in `semantics="navigation"`; rendered as an anchor on web. */
  href?:string;
}
export interface TabBarProps extends Omit<ViewProps,"children"|"role"> {
  tabs:readonly TabBarTab[];
  /**
   * `tabs` (default): a tablist that switches a panel, `aria-selected` on the
   * active tab. `navigation`: route links with `aria-current="page"` and no
   * tab roles, because going to a section is not switching a tab panel.
   */
  semantics?:"tabs"|"navigation";
  /**
   * `navigation`: phone bottom bar, icon over label, tabs share the full width.
   * `compact`: pane tabs, icon beside label. A compact bar is as wide as its
   * tabs, so it can sit in a header row beside actions or a title; it shrinks
   * only when the row runs out of room, and labels truncate only then.
   */
  density?:"navigation"|"compact";
  "aria-label"?:string;
  className?:string;
  tabClassName?:string;
  labelClassName?:string;
  unstyled?:boolean;
}
const renderIcon=(icon:TabBarTab["icon"],state:TabIconState)=>typeof icon==="function"?icon(state):icon;

/**
 * Presentational tab bar: the router or pane owner holds the active tab and
 * passes it in. In `tabs` mode on web the active tab is the only Tab stop and
 * arrows (flipped in RTL) move and activate, Home/End jump. Every tab is at
 * least the theme's `targetSize` (44pt without a provider) in both dimensions.
 */
export function TabBar({
  tabs,semantics="tabs",density="navigation","aria-label":ariaLabel="Navigation",
  className,tabClassName,labelClassName,unstyled=false,...rest
}:TabBarProps){
  const styled=!unstyled,nav=semantics==="navigation",compact=density==="compact";
  // The classes below give 44 (56 tall for full-width tabs). A larger theme
  // target is applied inline, which every host honours over a class name.
  const target=useTargetSize();
  const raised=target>44?{minWidth:target,minHeight:compact?target:Math.max(target,56)}:undefined;
  const refs=useRef<(ComponentRef<typeof Pressable>|null)[]>([]);
  const off=tabs.map(t=>!!t.disabled);
  const activeIndex=tabs.findIndex(t=>t.active);
  const stop=rovingStop(activeIndex,off);
  const onKeyDown=(i:number)=>(event:unknown)=>{
    const k=webKey(event);
    if(isModified(k))return;
    const next=nextChoiceIndex(i,k.key,off,{axis:"horizontal",rtl:domIsRTL(k.currentTarget)||I18nManager.isRTL});
    if(next===null)return;
    k.preventDefault();
    (refs.current[next] as unknown as {focus?:()=>void}|null)?.focus?.();
    tabs[next]?.onPress?.();
  };
  // Compact bars size to their tabs instead of claiming the whole row: a
  // full-width bar beside a header action pushed the action out of the pane
  // and left the tab no room to keep its label (Forge Design Studio, 2026-11-05).
  // iOS has no tab trait. VoiceOver announces "tab, 1 of 2" for buttons inside
  // a container with the tab bar trait, which RN sets for accessibilityRole
  // "tabbar"; RN maps role "tab" to no trait at all, so the tabs read as plain
  // groups. Web keeps tablist/tab, and Android maps role "tab" to TalkBack's
  // "Tab" role description.
  const iosTabs=Platform.OS==="ios"&&!nav;
  return <View {...rest} {...(iosTabs?{accessibilityRole:"tabbar" as const}:{role:nav?"navigation" as const:"tablist" as const})} aria-label={ariaLabel}
    {...{className:joinClasses(compact?"min-w-0 shrink flex-row items-stretch":"w-full min-w-0 flex-row items-stretch",
      styled&&(compact?"gap-0.5":"border-t border-border bg-surface-raised px-1 py-1"),className)}}>
    {tabs.map((tab,i)=>{
      const active=!!tab.active;
      const web=Platform.OS==="web";
      const linkProps=nav&&tab.href&&web?{href:tab.href}:{};
      return <Pressable key={tab.key} ref={node=>{refs.current[i]=node;}}
        {...(iosTabs?{accessibilityRole:"button" as const}:{role:nav?"link" as const:"tab" as const})}
        aria-label={tab.label}
        aria-selected={nav?undefined:active}
        aria-disabled={tab.disabled||undefined}
        disabled={tab.disabled}
        accessibilityState={nav?{disabled:!!tab.disabled}:{selected:active,disabled:!!tab.disabled}}
        onPress={tab.onPress}
        style={raised}
        {...linkProps}
        {...(web?{
          "aria-current":nav&&active?"page":undefined,
          ...(nav?{}:{onKeyDown:onKeyDown(i),tabIndex:i===stop?0:-1}),
        }:{})}
        {...{className:joinClasses("min-h-11 min-w-11 items-center justify-center",
          // A compact tab keeps its content width (grow 0, basis auto) and shrinks only once the bar is full; the icon never shrinks.
          compact?"min-w-0 shrink grow-0 basis-auto flex-row gap-1.5 px-2":"flex-1 gap-1 px-1 py-1.5 min-h-14",
          styled&&"rounded-control focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none",
          styled&&(active?"bg-primary forced-colors:border-2 forced-colors:border-[Highlight]":"bg-transparent hover:bg-surface-sunken"),
          tab.disabled&&"opacity-50",tabClassName)}}>
        {tab.icon?<View aria-hidden {...{className:"shrink-0 items-center justify-center"}}>{renderIcon(tab.icon,{active})}</View>:null}
        <Text numberOfLines={1} {...{className:joinClasses(styled&&"text-sm font-medium",
          compact&&"min-w-0 shrink",
          styled&&(active?"text-on-primary":"text-text-muted"),labelClassName)}}>{tab.label}</Text>
      </Pressable>;
    })}
  </View>;
}

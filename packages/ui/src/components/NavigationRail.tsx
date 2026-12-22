import { androidRenderer } from "./android-rail.ts";
import {
  createContext,useCallback,useContext,useLayoutEffect,useRef,useSyncExternalStore,
  type ComponentRef,type ReactNode,type Ref
} from "react";
import {
  I18nManager,Platform,Pressable,ScrollView,StyleSheet,Text,View,
  type ViewProps
} from "react-native";
import { domIsRTL,isModified,nextChoiceIndex,rovingStop,webKey } from "./forms/choice-keys.ts";
import { joinClasses } from "./styles.ts";
import type { LocalStore } from "./local-store.ts";

let graphemes:Intl.Segmenter|undefined;
function collapsedInitial(label:string){
  const text=label.trim();
  // A single visible character can span several code points.
  if(typeof Intl!=="undefined"&&typeof Intl.Segmenter==="function"){
    graphemes??=new Intl.Segmenter(undefined,{granularity:"grapheme"});
    return graphemes.segment(text).containing(0)?.segment;
  }
  return Array.from(text)[0];
}

type RailEdge = "left"|"right";
const RailPlacement = createContext<{edge:RailEdge;rtl:boolean}|undefined>(undefined);

// The root UI import works without Zustand, so these snapshots have no runtime peer.
function useNavigationStore<T>(initial:()=>T):readonly [T,LocalStore<T>]{
  const instance=useRef<LocalStore<T>|null>(null);
  if(!instance.current){
    let snapshot=initial();
    const listeners=new Set<()=>void>();
    instance.current={
      get:()=>snapshot,
      set(next){
        const value=typeof next==="function"?(next as (previous:T)=>T)(snapshot):next;
        if(Object.is(snapshot,value))return;
        snapshot=value;
        for(const listener of [...listeners])listener();
      },
      subscribe(listener){
        listeners.add(listener);
        return ()=>{listeners.delete(listener);};
      },
    };
  }
  const store=instance.current;
  return [useSyncExternalStore(store.subscribe,store.get,store.get),store];
}

function useHostView(ref:Ref<ComponentRef<typeof View>>|undefined){
  const host=useRef<ComponentRef<typeof View>|null>(null);
  const connect=useCallback((node:ComponentRef<typeof View>|null)=>{
    host.current=node;
    if(typeof ref==="function"){
      const cleanup=ref(node);
      if(cleanup)return ()=>{host.current=null;cleanup();};
    }else if(ref)ref.current=node;
  },[ref]);
  return [host,connect] as const;
}

export interface NavigationItem {
  readonly id:string;
  readonly label:string;
  readonly icon?:ReactNode;
  /** Android vector drawable name. The cross-platform icon remains the fallback. */
  readonly androidDrawable?:string;
  readonly glyph?:string;
  readonly disabled?:boolean;
}
export interface NavigationRailProps extends Omit<ViewProps,"children"> {
  items:readonly NavigationItem[];
  /** Shells that account for system insets can align the first action below their header. */
  alignTop?:boolean;
  indicatorColor?:string;
  activeColor?:string;
  foregroundColor?:string;
  backgroundColor?:string;
  /** The active destination. Omit to let the rail own selection. */
  selectedId?:string|null;
  defaultSelectedId?:string|null;
  onSelectionChange?:(id:string)=>void;
  /** Collapses labels, retaining a glyph and the full hit area. */
  collapsed?:boolean;
  className?:string;
  unstyled?:boolean;
  itemClassName?:string;
  selectedItemClassName?:string;
  labelClassName?:string;
  /** Inner border placement when standalone. RailLayout owns the composed edge. */
  edge?:RailEdge;
  /** The same enclosing view receives style, className and testID. */
  ref?:Ref<ComponentRef<typeof View>>;
}

/** Shared semantic rail; never determines hardware identity from width. */
export function NavigationRail({
  items,alignTop=false,indicatorColor,activeColor,foregroundColor,backgroundColor,selectedId,defaultSelectedId=null,onSelectionChange,collapsed=false,edge,
  className,unstyled=false,itemClassName,selectedItemClassName,labelClassName,style,ref,onBlur,...rest
}:NavigationRailProps) {
  const placement=useContext(RailPlacement), physicalEdge=placement?.edge??edge??"left";
  const [host,connect]=useHostView(ref);
  const web=Platform.OS==="web", ios=Platform.OS==="ios";
  const refs=useRef<(ComponentRef<typeof Pressable>|null)[]>([]);
  const [local,store]=useNavigationStore<{focused:string|null;selected:string|null}>(()=>({
    focused:null,selected:defaultSelectedId,
  }));
  const selected=selectedId===undefined?local.selected:selectedId;
  const disabled=items.map(item=>!!item.disabled);
  const activeIndex=items.findIndex(item=>item.id===selected);
  const focusIndex=items.findIndex(item=>item.id===local.focused);
  const authored=StyleSheet.flatten(style);
  const ownsWidth=authored?.width!==undefined;
  const focusedAvailable=focusIndex>=0&&!disabled[focusIndex];
  const stop=rovingStop(focusedAvailable?focusIndex:activeIndex,disabled);
  const rtl=authored?.direction==="rtl"||(
    authored?.direction!=="ltr"&&(placement?.rtl??I18nManager.isRTL)
  );
  // Logical widths avoid React Native's optional physical left/right swap.
  const nativeBorder=web||unstyled?undefined:((physicalEdge==="right")!==rtl
    ?{borderStartWidth:StyleSheet.hairlineWidth}:{borderEndWidth:StyleSheet.hairlineWidth});

  useLayoutEffect(()=>{
    if(!web||local.focused===null||focusedAvailable)return;
    store.set(current=>current.focused!==local.focused?current:{...current,focused:null});
    const root=host.current;
    if(!(root instanceof Element))return;
    const document=root.ownerDocument, active=document.activeElement;
    // A removed tab can drop browser focus on body without dispatching blur.
    // Leave focus alone when the app has already moved it outside the rail.
    const inRail=active!==null&&root.contains(active);
    if(!inRail&&active!==document.body&&active!==document.documentElement)return;
    if(stop>=0)refs.current[stop]?.focus();
    else if(inRail&&active instanceof HTMLElement)active.blur();
  },[web,local.focused,focusedAvailable,stop,store,host]);

  // An input method owns its composing keys. React Native Web 0.22 starts a
  // press on a composing Space or Enter over a tab, and prevents its default,
  // before the rail's own key handler can step aside, so they stop here.
  useLayoutEffect(()=>{
    const root=host.current as unknown as EventTarget|null;
    if(!web||typeof root?.addEventListener!=="function")return;
    const composing=(event:Event)=>{
      const key=event as KeyboardEvent;
      if(key.isComposing||key.keyCode===229)event.stopPropagation();
    };
    root.addEventListener("keydown",composing,true);
    return ()=>root.removeEventListener("keydown",composing,true);
  },[web,host]);

  const rememberFocus=(id:string|null)=>store.set(current=>
    current.focused===id?current:{...current,focused:id});
  const press=(id:string)=>{
    if(selectedId===undefined)store.set(current=>
      current.selected===id?current:{...current,selected:id});
    onSelectionChange?.(id);
  };
  const onKeyDown=(index:number)=>(event:unknown)=>{
    // Let the IME move through and commit candidates without changing routes.
    const native=(event as {nativeEvent?:KeyboardEvent}).nativeEvent;
    if(native?.isComposing||native?.keyCode===229)return;
    const key=webKey(event);
    if(disabled[index]||isModified(key)||key.shiftKey)return;
    // Judge activation modifiers at keydown, before any modifier is released.
    if(key.key==="Enter"||key.key===" "||key.key==="Spacebar"){
      key.preventDefault();
      const item=items[index];
      if(item&&!(event as {repeat?:boolean}).repeat)press(item.id);
      return;
    }
    const next=nextChoiceIndex(index,key.key,disabled,{axis:"vertical"});
    if(next===null)return;
    key.preventDefault();
    refs.current[next]?.focus();
  };

  const MaterialRail = items.length > 0 && items.length <= 20 &&
    (typeof authored?.width!=="number" || authored.width>=64) &&
    items.every(item=>!item.icon || item.androidDrawable || item.glyph)
    ? androidRenderer() : null;
  if(MaterialRail) {
    return <View {...rest} ref={connect} onBlur={onBlur} {...{className}}
      style={[{width:collapsed?80:208,flexShrink:0},nativeBorder,style,{paddingHorizontal:0}]}>
      <MaterialRail items={items} expanded={!collapsed} alignTop={alignTop}
        width={typeof authored?.width==="number"?authored.width:undefined}
        activeColor={activeColor} foregroundColor={foregroundColor}
        backgroundColor={backgroundColor} indicatorColor={indicatorColor}
        selectedId={activeIndex<0?null:selected} onSelectionChange={press}/>
    </View>;
  }
  const portable = (
    <View
      {...rest}
      ref={connect}
      {...{className:joinClasses(
        "items-center",!unstyled&&"gap-1",
        !unstyled&&!ownsWidth&&(collapsed?"w-16":"w-52"),
        !unstyled&&"bg-surface-raised py-3",
        !unstyled&&"border-border",
        !unstyled&&web&&(physicalEdge==="right"?"border-l":"border-r"),
        className
      )}}
      style={[{flexShrink:0,minWidth:44},!web&&{direction:rtl?"rtl":"ltr"},nativeBorder,style]}
      accessibilityRole="tablist"
      {...(ios?{accessibilityRole:"tabbar" as const}:null)}
      {...(web?{"aria-orientation":"vertical"}:null)}
      onBlur={web?event=>{
        const {currentTarget,relatedTarget}=event as unknown as {currentTarget?:Element;relatedTarget?:Node|null};
        if(!(relatedTarget instanceof Node)||!currentTarget?.contains(relatedTarget))rememberFocus(null);
        onBlur?.(event);
      }:onBlur}
    >
      {items.map((item,index)=> {
        const active=item.id===selected;
        return <Pressable
          key={item.id}
          ref={node=>{refs.current[index]=node;}}
          onPress={event=>{
            // RN Web also dispatches Enter on keyup. Keep pointer and synthesized clicks.
            if(!web||event.type!=="keyup")press(item.id);
          }}
          disabled={item.disabled}
          accessibilityRole="tab"
          {...(ios?{accessibilityRole:"button" as const}:null)}
          // An expanded web rail names each tab from its visible label (WCAG
          // 2.5.3 Label in Name; the icon is hidden). Native screen readers and
          // the collapsed rail, which shows only an icon or initial, keep it.
          accessibilityLabel={web&&!collapsed?undefined:item.label}
          accessibilityState={{selected:active,disabled:disabled[index]}}
          aria-selected={active}
          aria-disabled={item.disabled}
          {...(web?{onKeyDown:onKeyDown(index),tabIndex:index===stop?0:-1,
            onFocus:()=>rememberFocus(item.id)}:null)}
          style={[{minHeight:44,minWidth:44}, !web && unstyled && {
            alignItems:"center",justifyContent:"center",width:"100%",gap:3,
            paddingVertical:6,borderRadius:22,backgroundColor:active?indicatorColor:undefined
          }]}
          {...{className:joinClasses(
            "w-full flex-row items-center",collapsed&&"justify-center",
            !unstyled&&"gap-2 rounded-control px-3 focus-visible:ring-2 focus-visible:ring-focus",
            !unstyled&&(active?"bg-primary forced-colors:border-2 forced-colors:border-[Highlight]":"bg-transparent hover:bg-surface-sunken active:bg-surface-sunken"),
            !unstyled&&item.disabled&&"opacity-40",
            itemClassName,active&&selectedItemClassName
          )}}
        >
          {item.icon ? <View accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants">
            {item.icon}
          </View> : null}
          {!collapsed||!item.icon ?
            <Text numberOfLines={1}
              {...(collapsed?{accessibilityElementsHidden:true,"aria-hidden":true,importantForAccessibility:"no" as const}:null)}
              {...{className:joinClasses(
                !collapsed&&"min-w-0 flex-1",!unstyled&&"text-sm",
                !unstyled&&collapsed&&"font-medium",
                !unstyled&&(active?"text-on-primary":"text-text"),labelClassName
              )}}
            >{collapsed?collapsedInitial(item.label):item.label}</Text> : null}
        </Pressable>;
      })}
    </View>
  );
  if (!web && alignTop) return <ScrollView
    contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
    automaticallyAdjustsScrollIndicatorInsets={false} scrollsToTop={false}
    keyboardShouldPersistTaps="handled" style={{width:"100%",flex:1}}>
    {portable}
  </ScrollView>;
  return portable;
}
/** Props for {@linkcode RailLayout}. */
export interface RailLayoutProps extends Omit<ViewProps,"children"> {
  children:ReactNode;
  rail:ReactNode;
  /** Physical placement, independent of text direction. */
  edge:RailEdge;
  className?:string;
  contentClassName?:string;
  /** Omit to inherit the web container or native locale direction. */
  isRTL?:boolean;
  /** The same enclosing view receives style, className and testID. */
  ref?:Ref<ComponentRef<typeof View>>;
}

/**
 * Places a rail at a physical edge beside the content. Preserves the physical
 * edge without resetting the rail or content locale.
 */
export function RailLayout({
 children,rail,edge,className,contentClassName,isRTL,style,ref,...props
}:RailLayoutProps){
 const [host,connect]=useHostView(ref);
 const web=Platform.OS==="web";
 const [inheritedRTL,direction]=useNavigationStore(()=>false);
 const styledDirection=StyleSheet.flatten(style)?.direction;
 const fallbackRTL=web?inheritedRTL:I18nManager.isRTL;
 const rtl=isRTL??(styledDirection==="rtl"?true:styledDirection==="ltr"?false:fallbackRTL);

 useLayoutEffect(()=>{
   if(!web||isRTL!==undefined||styledDirection==="rtl"||styledDirection==="ltr")return;
   // RN Web has no inherited CSS direction in the native layout event.
   // Watch the shell's own ancestor chain so locale changes don't need a remount.
   const node=host.current;
   if(!(node instanceof Element))return;
   const sync=()=>direction.set(domIsRTL(node));
   sync();
   const observer=new MutationObserver(sync);
   for(let current:Element|null=node;current;current=current.parentElement){
     observer.observe(current,{attributes:true,attributeFilter:["dir","class","style"]});
   }
   return ()=>observer.disconnect();
 },[web,isRTL,styledDirection,direction]);

 const directionStyle=isRTL!==undefined||!web?{direction:rtl?"rtl" as const:"ltr" as const}:undefined;
 const railSlot=<RailPlacement key="rail" value={{edge,rtl}}>{rail}</RailPlacement>;
 const content=<View key="content" {...{className:joinClasses("min-w-0 flex-1",contentClassName)}}>{children}</View>;
 return <View {...props} ref={connect}
  {...{className:joinClasses("flex-1",className)}}
  style={[style,directionStyle,{flexDirection:rtl?"row-reverse":"row"}]}>
    {edge==="left"?[railSlot,content]:[content,railSlot]}
  </View>;
}

/**
 * @deprecated Use `RailLayout`. Same component. `NavigationShell` is also the
 * name of the shell-kind type in `@nyc-tron/core/navigation` and of the
 * `@nyc-tron/nitro-ui` layout, so this name is kept only for existing imports.
 */
export const NavigationShell:typeof RailLayout=RailLayout;
/** @deprecated Use `RailLayoutProps`. */
export type NavigationShellProps=RailLayoutProps;

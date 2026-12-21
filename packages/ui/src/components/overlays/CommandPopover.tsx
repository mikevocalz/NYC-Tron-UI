import {useRef,useMemo,useLayoutEffect,type ComponentRef} from "react";
import {Modal,Platform,Pressable,ScrollView,Text,View,type PressableProps} from "react-native";
import {placePopover,hasUsableRegion,type Rect2D} from "./popover-position.ts";
import {cycleFocusTarget} from "./focus-cycle.ts";
import {useRestoreFocus} from "./focus-restore.ts";
import {joinClasses} from "../styles.ts";
import type { CommandMenuItem } from "@nyc-tron/core/overlays";
export type { CommandMenuItem } from "@nyc-tron/core/overlays";
export interface CommandPopoverProps{
 scope?:string;
 visible:boolean;
 onDismiss:()=>void;
 onSelect:(id:string)=>void;
 anchor:Rect2D;
 /** Use the usable nonoccluded regions from the foldable layout owner; never infer a hinge from width. */
 usableRegions:readonly Rect2D[];
 items:readonly CommandMenuItem[];
 width?:number;
 maxHeight?:number;
 className?:string;
 unstyled?:boolean;
 /** Optional overrides. When omitted the theme tokens (surface-raised, border,
  * text, text-muted, danger) apply, so light and dark follow the app theme. */
 surfaceColor?:string;
 borderColor?:string;
 textColor?:string;
 mutedTextColor?:string;
 dangerColor?:string;
 accessibilityLabel?:string;
 /** Surface ID; menu items append `-item-<id>` for native acceptance. */
 testID?:string;
 /**
  * Which enabled item takes focus when the menu opens on web, QNX and
  * Marathon: `"last"` for a menu opened with ArrowUp. @default "first"
  */
 initialFocus?:"first"|"last";
}
type KeyEvent=Parameters<NonNullable<PressableProps["onKeyDown"]>>[0];
// Web and desktop hosts use the same key fields.
const keyOf=(event:KeyEvent)=>(event.nativeEvent??event) as unknown as {
 key:string;shiftKey?:boolean;altKey?:boolean;ctrlKey?:boolean;metaKey?:boolean};

/** Items split into runs that share a `section` heading, in order. */
function sectionRuns(items:readonly CommandMenuItem[]){
 const runs:{section:string|undefined;items:CommandMenuItem[]}[]=[];
 for(const item of items){
  const last=runs[runs.length-1];
  if(last&&last.section===item.section)last.items.push(item);else runs.push({section:item.section,items:[item]});
 }
 return runs;
}

/**
 * RN Modal-backed portable overlay. Genuine WinUI/AppKit/SwiftUI/Compose menu adapters are separate.
 * Web keyboard: focus starts on the first enabled item, arrows/Home/End move,
 * Tab and Shift+Tab cycle inside the menu, Escape closes, and focus returns to
 * whatever opened it. A `checked` item is a `menuitemcheckbox` on web and
 * carries the checked state on native. Items with a `section` sit in a group
 * named by its heading; the heading is never focused or selected.
 */
export function CommandPopover({scope="commands",visible,onDismiss,onSelect,anchor,usableRegions,items,width=268,maxHeight=420,
 className,unstyled=false,surfaceColor,borderColor,textColor,mutedTextColor,dangerColor,
 accessibilityLabel="Commands",testID,initialFocus="first"}:CommandPopoverProps){
 const styled=!unstyled;
 const desktop=Platform.OS==="web"||String(Platform.OS)==="qnx"||String(Platform.OS)==="marathon";
 const refs=useRef(new Map<string,ComponentRef<typeof View>>());
 const available=hasUsableRegion(usableRegions);
 useRestoreFocus(visible&&available);
 const runs=sectionRuns(items);
 const headings=runs.filter(run=>run.section).length;
 const position=available?placePopover(anchor,usableRegions,width,Math.min(maxHeight,Math.max(56,items.length*60+headings*32+16))):undefined;
 const token=useMemo(()=>({}),[scope,visible]);
 const settled=useRef<object|null>(null);
 const committed=useRef<{token:object;available:boolean;items:typeof items;onSelect:typeof onSelect;onDismiss:typeof onDismiss}|null>(null);
 useLayoutEffect(()=>{committed.current={token,available,items,onSelect,onDismiss};});
 useLayoutEffect(()=>()=>{committed.current=null;},[]);
 const current=()=>visible&&settled.current!==token&&committed.current?.token===token&&committed.current.available?committed.current:null;
 const dismiss=()=>{const p=current();if(p){settled.current=token;p.onDismiss();}};
 const select=(id:string)=>{const p=current();if(p?.items.some(i=>i.id===id&&!i.disabled)){
   settled.current=token;try{p.onSelect(id);}finally{p.onDismiss();}
 }};
 const enabledIds=items.filter(item=>!item.disabled).map(item=>item.id);
 const focusItem=(id:string|undefined)=>{if(id)refs.current.get(id)?.focus?.();};
 const onItemKey=(event:KeyEvent,id:string)=>{
  if(!current())return;
  const {key,shiftKey,altKey,ctrlKey,metaKey}=keyOf(event);
  if(altKey||ctrlKey||metaKey)return;
  if(key==="Escape"){
   event.preventDefault?.();event.stopPropagation?.();dismiss();return;
  }
  if(key==="Enter"||key===" "||key==="Spacebar"){
   event.preventDefault?.();event.stopPropagation?.();select(id);return;
  }
  let target:string|undefined;
  if(key==="Tab")target=cycleFocusTarget(enabledIds,id,!!shiftKey);
  else if(key==="ArrowDown"||key==="ArrowUp")target=cycleFocusTarget(enabledIds,id,key==="ArrowUp");
  else if(key==="Home")target=enabledIds[0];
  else if(key==="End")target=enabledIds[enabledIds.length-1];
  else return;
  event.preventDefault?.();event.stopPropagation?.();focusItem(target);
 };
 const web=Platform.OS==="web";
 const renderItem=(item:CommandMenuItem)=><Pressable key={item.id} accessibilityRole="menuitem"
   // Only RN web accepts menuitemcheckbox; native keeps menuitem with the checked state.
   {...{role:(web&&item.checked!==undefined?"menuitemcheckbox":"menuitem") as PressableProps["role"]}}
   aria-checked={item.checked}
   testID={testID?`${testID}-item-${item.id}`:undefined}
   ref={node=>{if(node)refs.current.set(item.id,node);else refs.current.delete(item.id);}}
   accessibilityState={{disabled:item.disabled,...(item.checked!==undefined?{checked:item.checked}:null)}}
   disabled={item.disabled}
   onPress={()=>select(item.id)}
   {...{onKeyDown:(event:KeyEvent)=>onItemKey(event,item.id)}}
   {...{className:joinClasses(styled&&"border-b border-border focus-visible:bg-primary/10")}}
   style={{minHeight:56,paddingHorizontal:12,paddingVertical:7,justifyContent:"center",
     opacity:item.disabled?0.4:1,...(styled&&borderColor?{borderColor}:null)}}>
   <View style={{flexDirection:"row",alignItems:"center",gap:12}}>
     <Text {...{className:joinClasses(styled&&(item.danger?"text-danger":"text-text"))}}
       style={{flex:1,fontWeight:"600",...(styled&&(item.danger?dangerColor:textColor)?{color:item.danger?dangerColor:textColor}:null)}}>{item.label}</Text>
     {/* The mark repeats the checked state for sighted users; assistive tech reads the state. */}
     {item.checked?<Text aria-hidden accessibilityElementsHidden importantForAccessibility="no"
       {...{className:joinClasses(styled&&"text-text")}}>✓</Text>:null}
   </View>
   {item.description?<Text numberOfLines={2} {...{className:joinClasses(styled&&"text-text-muted")}}
     style={{fontSize:12,...(styled&&mutedTextColor?{color:mutedTextColor}:null)}}>{item.description}</Text>:null}
 </Pressable>;
 if(!position)return null;
 return <Modal visible={visible} transparent
    // A fading web Modal keeps its focus trap live while it fades and pulls
    // the restored focus back in; close instantly there.
    animationType={desktop?"none":"fade"} onRequestClose={dismiss}
    onShow={()=>{if(current()&&desktop)focusItem(initialFocus==="last"?enabledIds[enabledIds.length-1]:enabledIds[0]);}}
    accessibilityViewIsModal>
    <View style={{flex:1}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss menu" onPress={dismiss}
        // Pointer-only: keyboard users close with Escape, so Tab never lands here.
        focusable={false}
        {...{className:styled?"bg-text/25":undefined}} style={{position:"absolute",top:0,right:0,bottom:0,left:0}}/>
      <View testID={testID} accessibilityRole="menu" accessibilityLabel={accessibilityLabel}
        {...{className:joinClasses(styled&&"rounded-control border border-border bg-surface-raised",className)}}
        style={{position:"absolute",left:position.x,top:position.y,width:position.width,
          maxHeight:position.height,overflow:"hidden",
          ...(styled&&surfaceColor?{backgroundColor:surfaceColor}:null),
          ...(styled&&borderColor?{borderColor}:null)}}>
        <ScrollView keyboardShouldPersistTaps="handled">
          {runs.map((run,index)=>{
            const rows=run.items.map(item=>renderItem(item));
            if(!run.section)return rows;
            const headingId=(testID??"menu")+"-section-"+index;
            // APG grouped menu: the group takes its name from a presentational heading on web.
            return <View key={"section:"+index} role={"group" as never} aria-labelledby={headingId}>
              <Text nativeID={headingId} role={(web?"presentation":"heading") as never} accessibilityRole={web?undefined:"header"}
                {...{className:joinClasses(styled&&"px-3 pt-3 pb-1 text-xs font-semibold text-text-muted")}}
                style={styled&&mutedTextColor?{color:mutedTextColor}:undefined}>{run.section}</Text>
              {rows}
            </View>;
          })}
        </ScrollView>
      </View>
    </View>
 </Modal>;
}

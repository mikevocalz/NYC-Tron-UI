import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, type ComponentRef } from "react";
import { Text, View } from "react-native";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import { DEFAULT_TOOLTIP_DELAY_MS, validateTooltipLabel, type TooltipProps } from "./Tooltip.types.ts";
import { tooltipDescriptionIDs } from "./tooltip-model.ts";
export type { TooltipProps } from "./Tooltip.types.ts";

type Side={vertical:"below"|"above";horizontal:"start"|"end"};
type Rect={left:number;right:number;top:number;bottom:number};
type AnchorDescriptions={"aria-describedby"?:string;accessibilityDescribedBy?:string|readonly string[]};
const TOOLTIP_MAX_WIDTH=280;
const TOOLTIP_CLEARANCE=48;
/** Prefer the side with more room when near a window edge. */
function tooltipSide(anchor:Rect,viewport:{width:number;height:number}):Side{
  return {
    vertical:anchor.bottom+TOOLTIP_CLEARANCE>viewport.height&&anchor.top>TOOLTIP_CLEARANCE?"above":"below",
    horizontal:anchor.left+TOOLTIP_MAX_WIDTH>viewport.width&&anchor.right>=TOOLTIP_MAX_WIDTH?"end":"start",
  };
}

/**
 * RN web tooltip: appears after `delayMs` of hover or keyboard focus on the
 * anchor. The pointer can cross the gap into the bubble without dismissing
 * it. The bubble never takes focus or adds to the tab order.
 */
export function Tooltip({label,children,delayMs=DEFAULT_TOOLTIP_DELAY_MS,disabled=false,testID}:TooltipProps){
  const text=validateTooltipLabel(label);
  const local=useRef<StoreApi<{visible:boolean;side:Side}>|null>(null);
  if(!local.current)local.current=createStore(()=>({visible:false,side:{vertical:"below",horizontal:"start"} as Side}));
  const store=local.current;
  const visible=useStore(store,state=>state.visible);
  const side=useStore(store,state=>state.side);
  const wrapper=useRef<ComponentRef<typeof View>>(null);
  const bubble=useRef<ComponentRef<typeof View>>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const activity=useRef({hover:false,focus:false});
  const consumedEscape=useRef(false);
  const id="tron-tooltip-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const cancel=useCallback(()=>{
    if(timer.current!==null){clearTimeout(timer.current);timer.current=null;}
  },[]);
  const hide=useCallback(()=>{cancel();store.setState({visible:false});},[cancel,store]);
  const dismiss=useCallback(()=>{activity.current={hover:false,focus:false};hide();},[hide]);
  const enter=(kind:"hover"|"focus")=>{
    if(disabled)return;
    activity.current[kind]=true;
    if(timer.current!==null||store.getState().visible)return;
    timer.current=setTimeout(()=>{
      timer.current=null;
      const node=wrapper.current as unknown as HTMLElement|null;
      const rect=node?.getBoundingClientRect();
      const win=node?.ownerDocument.defaultView;
      store.setState({visible:true,side:rect&&win?.innerWidth&&win.innerHeight
        ?tooltipSide(rect,{width:win.innerWidth,height:win.innerHeight}):store.getState().side});
    },Math.max(0,delayMs));
  };
  const leave=(kind:"hover"|"focus")=>{
    activity.current[kind]=false;
    if(!activity.current.hover&&!activity.current.focus)hide();
  };
  useEffect(()=>{if(disabled)dismiss();return cancel;},[disabled,cancel,dismiss]);
  useEffect(()=>{
    const node=wrapper.current as unknown as HTMLElement|null;
    const doc=node?.ownerDocument;
    if(!node||!doc||disabled)return;
    const onKeyDown=(event:KeyboardEvent)=>{
      if(event.key!=="Escape"||(timer.current===null&&!store.getState().visible))return;
      if(node.contains(doc.activeElement)){
        consumedEscape.current=true;
        event.preventDefault();
        event.stopPropagation();
      }
      dismiss();
    };
    const onKeyUp=(event:KeyboardEvent)=>{
      if(event.key!=="Escape"||!consumedEscape.current)return;
      consumedEscape.current=false;
      // RN Web Modal closes on Escape keyup. One press should dismiss only
      // the focused tooltip, not both the tooltip and its containing modal.
      event.stopPropagation();
    };
    doc.addEventListener("keydown",onKeyDown,true);
    doc.addEventListener("keyup",onKeyUp,true);
    return ()=>{
      consumedEscape.current=false;
      doc.removeEventListener("keydown",onKeyDown,true);
      doc.removeEventListener("keyup",onKeyUp,true);
    };
  },[disabled,dismiss,store]);
  const shown=visible&&!disabled;
  useLayoutEffect(()=>{
    const anchor=wrapper.current as unknown as HTMLElement|null;
    const popup=bubble.current as unknown as HTMLElement|null;
    const win=anchor?.ownerDocument.defaultView;
    if(!shown||!anchor||!popup||!win||typeof popup.showPopover!=="function")return;
    const originalStyle=popup.getAttribute("style");
    const restoreInline=()=>{
      popup.removeAttribute("popover");
      if(originalStyle===null)popup.removeAttribute("style");
      else popup.setAttribute("style",originalStyle);
    };
    // Keep the popup a DOM descendant for pointer entry, but paint it above
    // sibling stacking contexts so ordinary surrounding text cannot block it.
    Object.assign(popup.style,{
      position:"fixed",inset:"auto",margin:"0",borderWidth:"0",background:"transparent",
      maxWidth:`min(${TOOLTIP_MAX_WIDTH}px, 100vw)`,
    });
    popup.setAttribute("popover","manual");
    try{popup.showPopover();}
    catch{restoreInline();return;}
    const position=()=>{
      const rect=anchor.getBoundingClientRect(),width=popup.offsetWidth,height=popup.offsetHeight;
      const right=side.horizontal==="end";
      const left=right?rect.right-width:rect.left;
      const above=side.vertical==="above";
      popup.style.left=`${Math.max(0,Math.min(left,win.innerWidth-width))}px`;
      // Keep the bridge flush with the anchor. Moving the bubble above it
      // when below is crowded changes the padding edge, not the anchor.
      const opensAbove=above?rect.top>=height||win.innerHeight-rect.bottom<height
        :win.innerHeight-rect.bottom<height&&rect.top>=height;
      popup.style.paddingTop=opensAbove?"0":"4px";
      popup.style.paddingBottom=opensAbove?"4px":"0";
      popup.style.top=`${opensAbove?rect.top-height:rect.bottom}px`;
    };
    position();
    win.addEventListener("resize",position);
    win.addEventListener("scroll",position,true);
    const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(position):undefined;
    resize?.observe(anchor);
    resize?.observe(popup);
    return ()=>{
      resize?.disconnect();
      win.removeEventListener("resize",position);
      win.removeEventListener("scroll",position,true);
      restoreInline();
    };
  },[shown,side]);
  return <View ref={wrapper} style={{alignSelf:"flex-start",position:"relative"}}
    onPointerEnter={event=>{if(event.nativeEvent.pointerType!=="touch")enter("hover");}}
    onPointerLeave={()=>leave("hover")}
    onFocus={()=>enter("focus")} onBlur={event=>{
      const {currentTarget,relatedTarget}=event as unknown as {currentTarget:HTMLElement;relatedTarget:Node|null};
      if(!(relatedTarget instanceof Node)||!currentTarget.contains(relatedTarget))leave("focus");
    }}>
    {/* The control itself carries the description, not this wrapper. */}
    {shown&&isValidElement<AnchorDescriptions>(children)
      ?cloneElement(children,{"aria-describedby":tooltipDescriptionIDs(
        children.props["aria-describedby"]??children.props.accessibilityDescribedBy,id)})
      :children}
    {shown?<View ref={bubble}
      // Padding bridges the visible gap without changing the bubble recipe.
      style={{position:"absolute",zIndex:10,maxWidth:TOOLTIP_MAX_WIDTH,width:"max-content" as unknown as number,
        ...(side.vertical==="below"?{top:"100%",paddingTop:4}:{bottom:"100%",paddingBottom:4}),
        ...(side.horizontal==="start"?{left:0}:{right:0})}}>
      <View nativeID={id} role="tooltip" testID={testID}
        {...{className:"rounded-control bg-surface-raised border border-border px-2 py-1"}}>
        <Text {...{className:"text-sm text-text"}}>{text}</Text>
      </View>
    </View>:null}
  </View>;
}

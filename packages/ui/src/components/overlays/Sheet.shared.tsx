import {useImperativeHandle,useLayoutEffect,useMemo,useRef,type ReactNode} from "react";
import {Platform,Pressable,ScrollView,Text,View,type ViewProps} from "react-native";
import {joinClasses} from "../styles.ts";
import {useLocalStore} from "../useLocalStore.ts";
import {isSheetSnapIndex,requireCloseLabel,requireSheetTitle,resolveSnapPoints,sheetPresentation,SHEET_TARGET_SIZE,type SheetPresentation} from "./sheet-model.ts";
import {useTargetSize} from "../theme/theme-context.ts";
import type {SheetController,SheetProps} from "./Sheet.types.ts";

export function useSheet({open,defaultOpen=false,onOpenChange,controllerRef,snapPoints,dismissible=true}:SheetProps){
  const [state,store]=useLocalStore(()=>({open:defaultOpen,index:0,revision:0}));
  const snaps=useMemo(()=>resolveSnapPoints(snapPoints),[snapPoints]);
  const visible=open??state.open;
  const index=isSheetSnapIndex(state.index,snaps?.length??0)?state.index:0;
  const latest=useRef({open,onOpenChange,dismissible,snaps});
  useLayoutEffect(()=>{latest.current={open,onOpenChange,dismissible,snaps};});
  const commands=useMemo<SheetController>(()=>{
    const request=(next:boolean)=>{
      const owner=latest.current;
      if(next===(owner.open??store.get().open))return false;
      if(owner.open===undefined)store.set(previous=>({...previous,open:next}));
      owner.onOpenChange?.(next);
      return true;
    };
    const select=(next:number)=>store.set(previous=>({...previous,index:next,revision:previous.revision+1}));
    return {
      present(next){
        const count=latest.current.snaps?.length??0;
        if(next!==undefined&&!isSheetSnapIndex(next,count))return false;
        if(count)select(next??0);
        request(true);
        return true;
      },
      dismiss:()=>request(false),
      snapToIndex(next){
        const owner=latest.current;
        if(!(owner.open??store.get().open)||!isSheetSnapIndex(next,owner.snaps?.length??0))return false;
        select(next);
        return true;
      },
    };
  },[store]);
  useImperativeHandle(controllerRef,()=>commands,[commands]);
  return {visible,index,revision:state.revision,snaps,commands,
    dismissSystem:()=>{if(latest.current.dismissible)commands.dismiss();},
  };
}

export function useSheetPresentation(open:boolean){
  const [presence,store]=useLocalStore<SheetPresentation>(()=>({phase:open?"presented":"hidden",generation:0}));
  const {generation,phase}=presence;
  useLayoutEffect(()=>{store.set(current=>sheetPresentation(current,{type:"sync",open}));},[phase,generation,open,store]);
  return {phase,generation,
    isPresented:()=>{
      const current=store.get();
      return current.generation===generation&&current.phase==="presented";
    },
    closing:()=>store.set(current=>sheetPresentation(current,{type:"closing",generation})),
    closed:()=>store.set(current=>sheetPresentation(current,{type:"closed",generation})),
  };
}

export function SheetSurface({props,onClose,handle,fill,onHeaderLayout}:{
  props:SheetProps;onClose:()=>void;handle?:ReactNode;fill:boolean;onHeaderLayout?:ViewProps["onLayout"]
}){
  const {ref,title,children,closeLabel,closeIcon,testID,style,className,headerClassName,titleClassName,
    closeClassName,bodyClassName,bodyMode="scroll",unstyled=false}=props;
  const name=requireSheetTitle(title),close=requireCloseLabel(closeLabel),styled=!unstyled;
  const targetSize=Math.max(SHEET_TARGET_SIZE,useTargetSize());
  return (
    <View ref={ref} testID={testID} style={[{minHeight:0},fill&&{flex:1},style]}
      {...{className:joinClasses("w-full min-w-0",styled&&"bg-surface-raised",className)}}>
      {handle}
      <View onLayout={onHeaderLayout} {...{className:joinClasses("flex-row items-center gap-3",styled&&"pe-2 ps-4 pt-2",headerClassName)}}>
        <Text accessibilityRole="header" aria-level={2}
          {...{className:joinClasses("min-w-0 flex-1",styled&&"text-lg font-semibold leading-6 text-text",titleClassName)}}>{name}</Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={close}
          testID={testID?testID+"-close":undefined} style={{minWidth:targetSize,minHeight:targetSize}}
          {...{className:joinClasses("shrink-0 items-center justify-center",
            styled&&"rounded-control focus-visible:ring-2 focus-visible:ring-focus forced-colors:focus-visible:outline hover:bg-surface-sunken active:opacity-80 motion-reduce:transition-none",
            closeClassName)}}>
          <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {closeIcon??<CloseGlyph/>}
          </View>
        </Pressable>
      </View>
      {bodyMode==="custom"?
        <View style={{minHeight:0,flexShrink:1,flexGrow:fill?1:0}} {...{className:bodyClassName}}>{children}</View>
        :<ScrollView style={{minHeight:0,flexShrink:1,flexGrow:fill?1:0}} keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS==="ios"} nestedScrollEnabled
          {...{contentContainerClassName:joinClasses(styled&&"px-4 pb-6 pt-2",bodyClassName)}}>
          {children}
        </ScrollView>}
    </View>
  );
}

/** The close icon inherits the app's text token. */
function CloseGlyph(){
  return (
    <View style={{width:16,height:16,alignItems:"center",justifyContent:"center"}}>
      <View style={{position:"absolute",width:16,height:2,borderRadius:1,transform:[{rotate:"45deg"}]}}
        {...{className:"bg-text"}}/>
      <View style={{position:"absolute",width:16,height:2,borderRadius:1,transform:[{rotate:"-45deg"}]}}
        {...{className:"bg-text"}}/>
    </View>
  );
}

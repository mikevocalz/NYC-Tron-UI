import {BottomSheet,Group,RNHostView} from "@expo/ui/swift-ui";
import {frame,interactiveDismissDisabled,onGeometryChange,presentationDetents,presentationDragIndicator,type PresentationDetent} from "@expo/ui/swift-ui/modifiers";
import {Host} from "@expo/ui";
import {useWindowDimensions} from "react-native";
import {useLocalStore} from "../useLocalStore.ts";
import {SheetSurface,useSheet,useSheetPresentation} from "./Sheet.shared.tsx";
import {SHEET_HEADER_MIN,SHEET_TARGET_SIZE,sheetSnapHeight} from "./sheet-model.ts";
import {useTargetSize} from "../theme/theme-context.ts";
import type {SheetProps} from "./Sheet.types.ts";

const sameDetent=(a:PresentationDetent,b:PresentationDetent)=>{
  if(typeof a==="string"||typeof b==="string")return a===b;
  if("height" in a)return "height" in b&&a.height===b.height;
  return "fraction" in b&&a.fraction===b.fraction;
};

export function Sheet(props:SheetProps){
  const {visible,snaps,index,commands,dismissSystem}=useSheet(props);
  const dismissible=props.dismissible??true;
  const targetSize=Math.max(SHEET_TARGET_SIZE,useTargetSize());
  const presence=useSheetPresentation(visible);
  const {width,height}=useWindowDimensions();
  // A presented RN root can report its intrinsic height even when SwiftUI
  // clips it to the active detent. Bound the scroll viewport to the actual
  // presentation, including on keyboard, rotation and split-view changes.
  const [viewport,viewportStore]=useLocalStore<null|{generation:number;width:number;height:number}>(()=>null);
  const {generation}=presence;
  const measured=viewport?.generation===generation?viewport:null;
  const [headerHeight,headerStore]=useLocalStore(()=>SHEET_HEADER_MIN-SHEET_TARGET_SIZE+targetSize);
  const detents=snaps?.map(point=>point==="half"?"medium":point==="full"?"large"
    :sheetSnapHeight(point,height)<headerHeight?{height:headerHeight}:point);
  const surface=snaps?{...props,style:[props.style,{
    flex:0,width:Math.min(width,measured?.width??width),
    height:Math.min(height,measured?.height??Math.max(headerHeight,sheetSnapHeight(snaps[index],height))),
  }]}:props;
  return (
    <Host style={{position:"absolute"}} pointerEvents="none" colorScheme={props.colorScheme}>
      <BottomSheet key={presence.generation} isPresented={presence.phase==="presented"}
        onIsPresentedChange={next=>{
          if(next||!presence.isPresented())return;
          dismissSystem();
          presence.closing();
        }}
        onDismiss={()=>{
          if(presence.isPresented())dismissSystem();
          presence.closed();
        }} fitToContents={!detents}>
        <Group modifiers={[
          frame({maxWidth:Infinity,...(detents?{minWidth:0,minHeight:0,maxHeight:Infinity}:{}),alignment:"topLeading"}),
          ...(detents?[onGeometryChange(({width,height})=>{
            if(!presence.isPresented()||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
            viewportStore.set(old=>old?.generation===generation&&old.width===width&&old.height===height
              ?old:{generation,width,height});
          })]:[]),
          interactiveDismissDisabled(!dismissible),
          presentationDragIndicator(dismissible?"visible":"hidden"),
          ...(detents?[presentationDetents(detents,{selection:detents[index],onSelectionChange:next=>{
            const selected=detents.findIndex(detent=>sameDetent(detent,next));
            if(selected!==index)commands.snapToIndex(selected);
          }})]:[]),
        ]}>
          <RNHostView matchContents={detents?false:{vertical:true}}>
            <SheetSurface props={surface} onClose={commands.dismiss} fill={!!detents}
              onHeaderLayout={event=>headerStore.set(Math.max(targetSize,event.nativeEvent.layout.height))}/>
          </RNHostView>
        </Group>
      </BottomSheet>
    </Host>
  );
}

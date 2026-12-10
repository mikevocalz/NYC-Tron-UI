import {BottomSheet,Group,RNHostView} from "@expo/ui/swift-ui";
import {frame,interactiveDismissDisabled,presentationDetents,presentationDragIndicator,type PresentationDetent} from "@expo/ui/swift-ui/modifiers";
import {Host} from "@expo/ui";
import {useWindowDimensions} from "react-native";
import {useLocalStore} from "../useLocalStore.ts";
import {SheetSurface,useSheet,useSheetPresentation} from "./Sheet.shared.tsx";
import {SHEET_HEADER_MIN,SHEET_TARGET_SIZE,sheetSnapHeight} from "./sheet-model.ts";
import type {SheetProps} from "./Sheet.types.ts";

const sameDetent=(a:PresentationDetent,b:PresentationDetent)=>{
  if(typeof a==="string"||typeof b==="string")return a===b;
  if("height" in a)return "height" in b&&a.height===b.height;
  return "fraction" in b&&a.fraction===b.fraction;
};

export function Sheet(props:SheetProps){
  const {visible,snaps,index,commands,dismissSystem}=useSheet(props);
  const dismissible=props.dismissible??true;
  const presence=useSheetPresentation(visible);
  const {height}=useWindowDimensions();
  const [headerHeight,headerStore]=useLocalStore(()=>SHEET_HEADER_MIN);
  const detents=snaps?.map(point=>point==="half"?"medium":point==="full"?"large"
    :sheetSnapHeight(point,height)<headerHeight?{height:headerHeight}:point);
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
          frame({maxWidth:Infinity,alignment:"topLeading"}),
          interactiveDismissDisabled(!dismissible),
          presentationDragIndicator(dismissible?"visible":"hidden"),
          ...(detents?[presentationDetents(detents,{selection:detents[index],onSelectionChange:next=>{
            const selected=detents.findIndex(detent=>sameDetent(detent,next));
            if(selected!==index)commands.snapToIndex(selected);
          }})]:[]),
        ]}>
          <RNHostView matchContents={detents?false:{vertical:true}}>
            <SheetSurface props={props} onClose={commands.dismiss} fill={!!detents}
              onHeaderLayout={event=>headerStore.set(Math.max(SHEET_TARGET_SIZE,event.nativeEvent.layout.height))}/>
          </RNHostView>
        </Group>
      </BottomSheet>
    </Host>
  );
}

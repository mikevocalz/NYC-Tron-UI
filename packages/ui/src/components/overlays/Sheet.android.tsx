import {useEffect,useRef} from "react";
import {StyleSheet,useWindowDimensions} from "react-native";
import {Column,ModalBottomSheet,RNHostView,type ModalBottomSheetRef} from "@expo/ui/jetpack-compose";
import {fillMaxHeight} from "@expo/ui/jetpack-compose/modifiers";
import {Host} from "@expo/ui";
import {androidSheetSnap} from "./sheet-model.ts";
import {SheetSurface,useSheet,useSheetPresentation} from "./Sheet.shared.tsx";
import type {SheetProps} from "./Sheet.types.ts";

export function Sheet(props:SheetProps){
  const {visible,snaps,index,revision,commands,dismissSystem}=useSheet(props);
  const presence=useSheetPresentation(visible);
  const {phase,generation}=presence;
  const sheet=useRef<ModalBottomSheetRef>(null);
  const {height}=useWindowDimensions();
  const partial=snaps?.some(point=>androidSheetSnap(point,height)==="partial")??false;
  const point=snaps?.[index];
  const expanded=point!==undefined&&androidSheetSnap(point,height)==="expanded";
  const dismissible=props.dismissible??true;
  const lastCommand=useRef({revision,expanded,generation});
  useEffect(()=>{
    if(phase!=="dismissing")return;
    const finish=presence.closed;
    // Finish the native exit even if an owner immediately asks to reopen.
    // A new presentation generation mounts after this one closes.
    const current=sheet.current;
    if(current)void current.hide().then(finish,finish);
    else finish();
  },[phase,generation]);
  useEffect(()=>{
    const before=lastCommand.current;
    lastCommand.current={revision,expanded,generation};
    if(phase!=="presented"||generation!==before.generation||!partial||!point||before.revision===revision&&before.expanded===expanded)return;
    const current=sheet.current;
    if(!current)return;
    // A request may be superseded by a gesture or a close while Compose settles.
    void (expanded?current.expand():current.partialExpand()).catch(()=>{});
  },[phase,generation,partial,point,revision,expanded]);

  if(phase==="hidden"||phase==="dismissed")return null;
  return (
    <Host style={StyleSheet.absoluteFill} pointerEvents="none" colorScheme={props.colorScheme}>
      <ModalBottomSheet key={generation} ref={sheet} onDismissRequest={()=>{
        if(presence.isPresented())dismissSystem();
        presence.closed();
      }}
        skipPartiallyExpanded={!partial} initialFullyExpanded={expanded}
        sheetGesturesEnabled={dismissible} showDragHandle={dismissible}
        properties={{shouldDismissOnBackPress:dismissible,shouldDismissOnClickOutside:dismissible}}>
        <Column modifiers={snaps?[fillMaxHeight()]:undefined}>
          <RNHostView matchContents={!snaps}>
            <SheetSurface props={props} onClose={commands.dismiss} fill={!!snaps}/>
          </RNHostView>
        </Column>
      </ModalBottomSheet>
    </Host>
  );
}

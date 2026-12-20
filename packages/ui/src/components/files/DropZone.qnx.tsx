import { useLayoutEffect, useMemo, useRef, type ComponentRef } from "react";
import { View } from "react-native";
import { useLocalStore } from "../useLocalStore.ts";
import { FilePicker } from "./FilePicker.native.tsx";
import { createDropSession } from "./DropZone.session.ts";
import { DropZoneCopy, dropZoneClasses } from "./DropZone.shared.tsx";
import type { DropZoneProps } from "./DropZone.types.ts";
export type { DropAsset, DropAssets, DropZoneProps } from "./DropZone.types.ts";

export function DropZone(props:DropZoneProps) {
  const {
    children, documentSource, onDocumentError, dropSource, readDataURL, onDrop, accept,
    allowedMimeTypes:_mime, multiple, disabled=false, title, description, browseLabel="Choose a file",
    includeBase64, onEnter:_enter, onExit:_exit, disableObjectUrl:_url,
    onError:_error, className, unstyled=false, ...rest
  }=props;
  const host=useRef<ComponentRef<typeof View>>(null);
  const latest=useRef(props);
  useLayoutEffect(()=>{latest.current=props;});
  const [active,store]=useLocalStore(()=>false);
  const enabled=!disabled && !!onDrop;
  // A pending picker result belongs only to the attachment that opened it.
  const owner=useMemo(()=>({current:null as ReturnType<typeof createDropSession>|null}),
    [enabled,dropSource,documentSource,readDataURL,includeBase64]);
  useLayoutEffect(()=>{
    if (!enabled || !host.current) return;
    const session=createDropSession(()=>latest.current,store.set);
    owner.current=session;
    session.attach(host.current);
    return ()=>{owner.current=null;session.dispose();};
  },[enabled,owner,store]);

  const canDrop=!!dropSource && !!onDrop;
  const browse = documentSource && onDrop && (!includeBase64 || readDataURL) ? (
    <FilePicker label={browseLabel} documentSource={documentSource}
      onError={error=>{if(owner.current){if(onDocumentError)onDocumentError(error);else throw error;}}}
      accept={accept} multiple={multiple} disabled={disabled} unstyled={unstyled}
      onDocuments={documents=>void owner.current?.drop({assets:documents.map(doc=>({
        uri:doc.uri,fileName:doc.name,type:doc.mimeType || "application/octet-stream",
      }))})}/>
  ) : null;
  return (
    <View {...rest} ref={host} collapsable={false} {...{ className: dropZoneClasses({ active, disabled, unstyled, className }) }}>
      {children ?? <DropZoneCopy title={canDrop ? title ?? "Drop a file here" : browse ? title ?? "Import files" : "File selection unavailable"}
        description={description} browse={browse} unstyled={unstyled} />}
    </View>
  );
}

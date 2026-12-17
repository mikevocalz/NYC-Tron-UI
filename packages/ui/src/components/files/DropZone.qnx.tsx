import { View } from "react-native";
import { FilePicker } from "./FilePicker.native.tsx";
import { acceptsFile } from "./drop-model.ts";
import { DropZoneCopy, dropZoneClasses } from "./DropZone.shared.tsx";
import type { DropZoneProps } from "./DropZone.types.ts";
export type { DropAsset, DropAssets, DropZoneProps } from "./DropZone.types.ts";

/** QNX has no system drop session in RN. Use the shell's URI picker instead. */
export function DropZone({
  children, documentSource, onDocumentError, onDrop, accept, allowedMimeTypes,
  multiple, disabled = false, title, description, browseLabel = "Choose a file",
  includeBase64, onEnter: _enter, onExit: _exit, disableObjectUrl: _url,
  onError: _error, className, unstyled = false, ...rest
}: DropZoneProps) {
  const available = !!documentSource && !!onDrop && !includeBase64;
  const browse = available ? (
    <FilePicker label={browseLabel} documentSource={documentSource} onError={onDocumentError}
      accept={accept} multiple={multiple} disabled={disabled} unstyled={unstyled}
      onDocuments={documents => {
        const assets = documents.map(doc => ({
          uri: doc.uri, fileName: doc.name, type: doc.mimeType || "application/octet-stream",
        })).filter(asset => acceptsFile(asset, accept, allowedMimeTypes));
        if (assets.length) onDrop({ assets });
      }} />
  ) : null;
  return (
    <View {...rest} {...{ className: dropZoneClasses({ active: false, disabled, unstyled, className }) }}>
      {children ?? <DropZoneCopy title={available ? title ?? "Import files" : "File selection unavailable"}
        description={description} browse={browse} unstyled={unstyled} />}
    </View>
  );
}

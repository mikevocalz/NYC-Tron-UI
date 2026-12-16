import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { Button } from "../Button.tsx";
import { uploadPercent } from "../data/dashboard-actions-model.ts";

export type UploadStatus = "queued" | "uploading" | "uploaded" | "failed" | "canceled";

export interface UploadRow {
  readonly id: string;
  readonly name: string;
  readonly status: UploadStatus;
  /** 0..1 from the application's upload provider, never guessed. */
  readonly progress?: number;
  readonly detail?: string;
}

export interface UploadManagerProps {
  label: string;
  rows: readonly UploadRow[];
  /** Caller-supplied FilePicker or DropZone. Choosing a file is not uploading it. */
  pickControl?: ReactNode;
  onRetry?: (id: string) => void;
  onCancel?: (id: string) => void;
  onRemove?: (id: string) => void;
  disabled?: boolean;
  emptyLabel?: string;
  statusLabels?: Readonly<Partial<Record<UploadStatus, string>>>;
}

const labels: Record<UploadStatus, string> = {
  queued: "Queued", uploading: "Uploading", uploaded: "Uploaded", failed: "Upload failed", canceled: "Canceled",
};

/** Shows provider-owned transfers and offers only the actions supplied by the app. */
export function UploadManager({
  label, rows, pickControl, onRetry, onCancel, onRemove, disabled,
  emptyLabel = "No files selected", statusLabels,
}: UploadManagerProps) {
  return <View {...{ className: "gap-2" }}>
    {disabled ? null : pickControl}
    {!rows.length ? <Text {...{ className: "text-text-muted" }}>{emptyLabel}</Text> : null}
    <View role="list" accessibilityLabel={label} {...{ className: "gap-2" }}>
      {rows.map(row => {
        const progress = row.status === "uploading" ? uploadPercent(row.progress) : undefined;
        const status = statusLabels?.[row.status] ?? labels[row.status];
        return <View key={row.id} role="listitem" {...{ className: "gap-1 rounded-control border border-border p-2" }}>
          <Text {...{ className: "text-text" }}>{row.name}</Text>
          <Text accessibilityLiveRegion="polite" {...{ className: "text-sm text-text-muted" }}>
            {progress === undefined ? status : status + ": " + progress + "%"}
          </Text>
          {row.detail ? <Text {...{ className: "text-sm text-text-muted" }}>{row.detail}</Text> : null}
          {(onRetry || onCancel || onRemove) ? <View {...{ className: "flex-row flex-wrap gap-2" }}>
            {onRetry && row.status === "failed" ? <Button title="Retry" accessibilityLabel={"Retry " + row.name}
              variant="secondary" disabled={disabled} onPress={() => { if (!disabled) onRetry(row.id); }}/> : null}
            {onCancel && row.status === "uploading" ? <Button title="Cancel" accessibilityLabel={"Cancel " + row.name}
              variant="secondary" disabled={disabled} onPress={() => { if (!disabled) onCancel(row.id); }}/> : null}
            {onRemove && row.status !== "uploading" ? <Button title="Remove" accessibilityLabel={"Remove " + row.name}
              variant="secondary" disabled={disabled} onPress={() => { if (!disabled) onRemove(row.id); }}/> : null}
          </View> : null}
        </View>;
      })}
    </View>
  </View>;
}

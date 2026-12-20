import { KitToastViewport, ToastProviderBase } from "./Toast.shared.tsx";
import type { ToastProviderProps } from "./Toast.types.ts";
export { Toast, useToast, KitToastViewport as ToastViewport } from "./Toast.shared.tsx";
export { createToastStore } from "./toast-model.ts";
export type {
  ToastAction, ToastApi, ToastInsets, ToastItem, ToastLive, ToastOptions, ToastPlacement, ToastProps,
  ToastProviderProps, ToastSnapshot, ToastStore, ToastStoreOptions, ToastTone, ToastViewportProps,
} from "./Toast.types.ts";

/** Keep queue ownership and timer cleanup in the shared provider on Qt. */
export function ToastProvider(props: ToastProviderProps) {
  return <ToastProviderBase {...props} Viewport={KitToastViewport} />;
}

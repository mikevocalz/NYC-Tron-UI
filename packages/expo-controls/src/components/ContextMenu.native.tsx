// Older module and name of NativeContextMenu, kept for existing imports of
// @nyc-tron/expo-controls/ContextMenu.
import { NativeContextMenu } from "./NativeContextMenu.native.tsx";
export { NativeContextMenu };
export type { NativeContextMenuProps, ContextMenuProps } from "./ContextMenu.types.ts";

/**
 * @deprecated Use `NativeContextMenu`. Same component, renamed because
 * `@nyc-tron/ui/components/shell/ContextMenu` exports a different
 * `ContextMenu` (`items`, `onSelect`, `label`).
 */
export const ContextMenu:typeof NativeContextMenu=NativeContextMenu;

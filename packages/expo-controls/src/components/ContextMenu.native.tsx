import { NativeActionMenu } from "./NativeActionMenu.native.tsx";
import type { NativeContextMenuProps } from "./ContextMenu.types.ts";
export type { NativeContextMenuProps, ContextMenuProps } from "./ContextMenu.types.ts";

/**
 * iOS and Android: the OS context menu (SwiftUI context menu, Compose
 * dropdown) on long press, through `NativeActionMenu`. A stylus long press
 * and a hardware-keyboard or pointer secondary click reach the same OS menu
 * where the platform routes them to the long-press interaction.
 */
export function NativeContextMenu({scope,accessibilityLabel,actions,onAction,children,disabled,testID}:NativeContextMenuProps){
  return <NativeActionMenu scope={scope} longPress trigger={children} actions={actions} onAction={onAction}
    disabled={disabled} accessibilityLabel={accessibilityLabel} testID={testID}/>;
}

/**
 * @deprecated Use `NativeContextMenu`. Same component, renamed because
 * `@nyc-tron/ui/components/shell/ContextMenu` exports a different
 * `ContextMenu` (`items`, `onSelect`, `label`).
 */
export const ContextMenu:typeof NativeContextMenu=NativeContextMenu;

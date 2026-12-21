import { ContextMenu as ShellContextMenu } from "@nyc-tron/ui/components/shell/ContextMenu";
import type { NativeContextMenuProps } from "./ContextMenu.types.ts";
import { menuActionsToCommandItems } from "./menu-model.ts";
export type { NativeContextMenuProps, ContextMenuProps } from "./ContextMenu.types.ts";

/**
 * Web: right-click and stylus barrel click (`contextmenu`), long press,
 * Shift+F10 and the Menu key, through the `@nyc-tron/ui` shell ContextMenu.
 * Groups become named sections and checked actions keep their state;
 * disabled actions and branches are left out.
 */
export function NativeContextMenu({scope,accessibilityLabel,actions,onAction,children,disabled,testID}:NativeContextMenuProps){
  const items=menuActionsToCommandItems(actions).filter(item=>!item.disabled);
  return <ShellContextMenu scope={scope} label={accessibilityLabel} items={items} onSelect={onAction} disabled={disabled}
    accessibilityLabel={accessibilityLabel} testID={testID}>{children}</ShellContextMenu>;
}

/**
 * @deprecated Use `NativeContextMenu`. Same component, renamed because
 * `@nyc-tron/ui/components/shell/ContextMenu` exports a different
 * `ContextMenu` (`items`, `onSelect`, `label`).
 */
export const ContextMenu:typeof NativeContextMenu=NativeContextMenu;

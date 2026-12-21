import { SplitButton } from "@nyc-tron/ui/components/shell/SplitButton";
import type { NativeSplitButtonProps } from "./NativeSplitButton.types.ts";
import { menuActionsToCommandItems } from "./menu-model.ts";
export type { NativeSplitButtonProps } from "./NativeSplitButton.types.ts";

/**
 * Web: the token-styled {@linkcode SplitButton} from `@nyc-tron/ui`. Groups
 * become named sections and checked actions keep their state; disabled actions
 * and branches are left out.
 */
export function NativeSplitButton({label,onPress,actions,onAction,menuLabel,disabled,testID}:NativeSplitButtonProps){
  const items=menuActionsToCommandItems(actions).filter(item=>!item.disabled);
  return <SplitButton label={label} onPress={onPress} items={items} onSelect={onAction}
    menuLabel={menuLabel} disabled={disabled} testID={testID}/>;
}

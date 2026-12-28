import type { CommandMenuItem } from "@nyc-tron/ui/components/overlays/CommandPopover";
/** Action semantics shared by native Expo and controlled RN web fallback. */
export interface TronMenuAction {
  readonly id: string;
  readonly title: string;
  readonly disabled?: boolean;
  readonly destructive?: boolean;
  readonly checked?: boolean;
  readonly subactions?: readonly TronMenuAction[];
  /** Inline sections are native section headings on iOS, dividers on Android. */
  readonly displayInline?: boolean;
}
export interface NativeMenuItem {
  readonly id: string;
  readonly title: string;
  readonly attributes?: { readonly disabled?: boolean; readonly destructive?: boolean };
  readonly state?: "on" | "off";
  subactions?: NativeMenuItem[];
  readonly displayInline?: boolean;
}
const ID=/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/;
/** Validation avoids ambiguous IDs, cyclic trees, and disabled actions firing. */
export function normalizeMenuActions(actions:readonly TronMenuAction[]):NativeMenuItem[]{
  const ids=new Set<string>();
  function visit(items:readonly TronMenuAction[],depth:number):NativeMenuItem[]{
    if(depth>4)throw new RangeError("Menu nesting exceeds four levels");
    return items.map(item=>{
      if(typeof item.title!=="string"||!item.title.trim())throw new TypeError("Menu title required");
      if(typeof item.id!=="string"||!ID.test(item.id)||ids.has(item.id))throw new TypeError("Duplicate or invalid menu ID");
      ids.add(item.id);
      if(item.subactions?.length && item.checked!==undefined)
        throw new TypeError("Action group cannot also be a checkbox");
      const nested=item.subactions?.length?visit(item.subactions,depth+1):undefined;
      return {
        id:item.id,title:item.title,
        ...(item.disabled||item.destructive?{attributes:{
          ...(item.disabled?{disabled:true}:{}),
          ...(item.destructive?{destructive:true}:{})
        }}:{}),
        ...(item.checked!==undefined?{state:item.checked?"on" as const:"off" as const}:{}),
        ...(nested?{subactions:nested}:{}),
        ...(item.displayInline?{displayInline:true}:{})
      };
    });
  }
  return visit(actions,0);
}
export function findEnabledMenuAction(
  actions:readonly TronMenuAction[],id:string
):TronMenuAction|undefined{
  for(const action of actions){
    if(action.id===id)return action.disabled?undefined:action;
    const result=action.subactions&&findEnabledMenuAction(action.subactions,id);
    if(result)return action.disabled?undefined:result;
  }
  return undefined;
}

/** The web presentation flattens sections; headings and disabled branches are not focus targets. */
export function enabledMenuLeaves(actions: readonly TronMenuAction[]): TronMenuAction[] {
  return actions.flatMap(action => action.disabled ? [] : action.subactions?.length
    ? enabledMenuLeaves(action.subactions) : [action]);
}

/** Resolve an arrow/Home/End target without retaining stale indices after an action update. */
export function menuFocusTarget(
  actions: readonly TronMenuAction[], currentId: string | undefined, key: string
): string | undefined {
  const items = enabledMenuLeaves(actions);
  if (!items.length) return undefined;
  if (key === "Home") return items[0]!.id;
  if (key === "End") return items[items.length - 1]!.id;
  if (key !== "ArrowDown" && key !== "ArrowUp") return undefined;
  const index = items.findIndex(item => item.id === currentId);
  if (index < 0) return items[key === "ArrowUp" ? items.length - 1 : 0]!.id;
  return items[(index + (key === "ArrowDown" ? 1 : -1) + items.length) % items.length]!.id;
}


/**
 * Adapter from the native menu model to `@nyc-tron/core/overlays`'
 * `CommandMenuItem`, which the shared `CommandPopover` draws: `title` becomes
 * `label`, `destructive` becomes `danger`, `checked` stays, and each group's
 * leaves carry the group's title as their `section` (nested group titles are
 * joined with " › "). A disabled group disables every leaf under it, matching
 * {@linkcode findEnabledMenuAction}. Validates the tree first.
 */
export function menuActionsToCommandItems(actions: readonly TronMenuAction[]): CommandMenuItem[] {
  normalizeMenuActions(actions);
  const out: CommandMenuItem[] = [];
  const visit = (items: readonly TronMenuAction[], section: string | undefined, groupDisabled: boolean) => {
    for (const item of items) {
      const disabled = groupDisabled || !!item.disabled;
      if (item.subactions?.length) {
        visit(item.subactions, section ? section + " › " + item.title : item.title, disabled);
        continue;
      }
      out.push({
        id: item.id, label: item.title,
        ...(disabled ? { disabled: true } : {}),
        ...(item.destructive ? { danger: true } : {}),
        ...(item.checked !== undefined ? { checked: item.checked } : {}),
        ...(section ? { section } : {}),
      });
    }
  };
  visit(actions, undefined, false);
  return out;
}

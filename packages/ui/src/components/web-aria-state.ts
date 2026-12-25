import { Platform, type AccessibilityState } from "react-native";

// WAI-ARIA 1.2 roles that may carry each state; axe-core's
// aria-allowed-attr rule uses the same table (required attributes included).
const selectedRoles = new Set(["tab", "option", "row", "gridcell", "treeitem", "rowheader", "columnheader"]);
const checkedRoles = new Set(["checkbox", "radio", "switch", "menuitemcheckbox", "menuitemradio", "option", "treeitem"]);
// Roles (and the generic element with no role) where aria-expanded is not allowed.
const noExpandedRoles = new Set(["option", "presentation", "radio", "scrollbar", "separator", "slider", "spinbutton", "textbox"]);

// React Native roles React Native Web writes under another ARIA name, or
// drops (null). Mirrors react-native-web's propsToAriaRole.
const webRoleNames: Record<string, string | null> = {
  adjustable: "slider", header: "heading", image: "img", summary: "region", none: "presentation",
  imagebutton: null, keyboardkey: null, label: null, text: null,
};

function webRole(role: string | undefined): string | undefined {
  if (!role) return undefined;
  const mapped = webRoleNames[role];
  return mapped === null ? undefined : mapped ?? role;
}

/**
 * The `accessibilityState` to give a host with `role` (the ARIA `role` prop
 * when set, else `accessibilityRole`).
 *
 * React Native Web 0.22 writes `accessibilityState.selected`, `checked` and
 * `expanded` as `aria-selected`, `aria-checked` and `aria-expanded` whatever
 * the role, and ARIA allows each only on some roles: a `button` with
 * `aria-selected` fails axe's aria-allowed-attr check. On web this drops
 * each state the role cannot carry, so the caller sets the web form itself
 * (`aria-pressed` for a toggle button, `aria-current` for the current item).
 * iOS, Android and QNX get `state` unchanged, so their selected trait and
 * checked state still reach VoiceOver and TalkBack.
 */
export function accessibilityStateForRole(
  role: string | undefined,
  state: AccessibilityState | undefined,
  os: string = Platform.OS,
): AccessibilityState | undefined {
  if (os !== "web" || !state) return state;
  const name = webRole(role);
  const { selected, checked, expanded, ...rest } = state;
  return {
    ...rest,
    ...(selected === undefined || !name || !selectedRoles.has(name) ? {} : { selected }),
    ...(checked === undefined || !name || !checkedRoles.has(name) ? {} : { checked }),
    ...(expanded === undefined || !name || noExpandedRoles.has(name) ? {} : { expanded }),
  };
}

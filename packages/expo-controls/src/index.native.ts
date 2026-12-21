// Native entry: the same public API as index.ts, with the platform-labelled
// NativeDropdown instead of the web <select> presentation.
// Select is the dropdown contract; NativeDropdown is its deprecated older name.
export { Select } from "./components/Select.native.tsx";
export type { SelectProps, SelectOption, SelectGroup } from "./components/Select.native.tsx";
export { NativeDropdown } from "./components/NativeDropdown.native.tsx";
export type { NativeDropdownProps, NativeDropdownOption, NativeDropdownGroup } from "./components/NativeDropdown.types.ts";
export type { TronMenuAction } from "./components/menu-model.ts";
export type { NativeActionMenuProps } from "./components/NativeActionMenu.types.ts";
export type {
  NativePopoverProps, NativePopoverAnchorProps, NativePopoverTriggerProps, NativePopoverTriggerState, Rect2D,
} from "./components/NativePopover.types.ts";
export type { TooltipProps } from "./components/Tooltip.types.ts";
export type { NativeSliderFieldProps } from "./components/NativeSliderField.types.ts";
export type { NativeSplitButtonProps } from "./components/NativeSplitButton.types.ts";
export type { NativeContextMenuProps, ContextMenuProps } from "./components/ContextMenu.types.ts";

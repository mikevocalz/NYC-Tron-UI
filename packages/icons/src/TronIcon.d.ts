import type { ReactNode } from "react";
import type { TronIconOptions } from "./index.js";
export interface TronIconProps extends TronIconOptions {
  name: string;
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  pressed?: boolean;
  hovered?: boolean;
  /**
   * Label for a meaningful standalone icon; exposes it as one image. Omit for
   * decorative icons, which are hidden from assistive technology. Ignored by
   * `TronIconButton`, whose `label` names the button.
   */
  accessibilityLabel?: string;
  testID?: string;
  renderRive?: (inputs: {
    name: string;
    selected: boolean;
    disabled: boolean;
    loading: boolean;
    pressed: boolean;
    hovered: boolean;
    status: "idle" | "success" | "error" | "recording";
    color: string;
    size: number;
    reducedMotion: boolean;
    artboard: "ForgeIcon";
    stateMachine: "ForgeIconStates";
  }) => ReactNode;
}
export interface TronIconButtonProps extends TronIconProps {
  label: string;
  onPress: () => void;
}
export declare function TronIcon(props: TronIconProps): ReactNode;
export declare function TronIconButton(props: TronIconButtonProps): ReactNode;
// Re-exported, not redeclared: the old names keep TronIcon's declaration identity.
export {
  /** @deprecated Use `TronIcon`. Same component. */
  TronIcon as ForgeIcon,
  /** @deprecated Use `TronIconButton`. Same component. */
  TronIconButton as ForgeIconButton,
};

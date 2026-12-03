import { createContext, useContext } from "react";
import { useColorScheme } from "nitro-ui-renderer";
import type { TronTheme } from "@nyc-tron/core/theme";
import { tronDarkTheme, tronLightTheme } from "@nyc-tron/core/presets/tron";

/**
 * The app's semantic theme for NitroUI layouts. The app owns it: pass its
 * own TronTheme here. Without a provider, layouts use Tron's neutral light
 * and dark presets, following the system appearance.
 */
export const TronNitroThemeContext = createContext<TronTheme | undefined>(undefined);

/** The provided theme, or Tron's neutral preset for the current appearance. */
export function useTronNitroTheme(): TronTheme {
  const provided = useContext(TronNitroThemeContext);
  const scheme = useColorScheme();
  return provided ?? (scheme === "dark" ? tronDarkTheme : tronLightTheme);
}

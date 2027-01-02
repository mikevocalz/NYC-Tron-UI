import { createContext, useContext } from "react";
import type { TronThemeContextValue } from "./TronThemeProvider.types.ts";

/**
 * The provider's context, kept apart from `TronThemeProvider.shared.tsx` so
 * components can read the theme without importing Uniwind, an optional peer
 * that QNX and Marathon hosts do not bundle.
 */
export const TronThemeContext=createContext<TronThemeContextValue|null>(null);

/**
 * The nearest `TronThemeProvider`'s theme, resolved appearance and CSS
 * variables, or `null` when no provider is above. `null` means the app's own
 * CSS variables are in charge, which is the default way to theme NYC-Tron.
 */
export function useTronTheme():TronThemeContextValue|null {
  return useContext(TronThemeContext);
}

/**
 * The smallest press target, in layout units, that Tron controls draw: the
 * nearest provider theme's `targetSize`, or 44 when the theme leaves it out
 * or no provider is above. Controls use it as their minimum width and
 * height, so an app on a dense panel raises every target from one place.
 */
export function useTargetSize():number {
  return useContext(TronThemeContext)?.theme.targetSize??44;
}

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

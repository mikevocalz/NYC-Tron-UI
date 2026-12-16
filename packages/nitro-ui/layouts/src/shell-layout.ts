// Navigation shell -> frames for the content and the navigation chrome.
// Pure, so the same physical-edge rules run under node tests. The shell
// kind comes from resolveNavigationShell in @nyc-tron/core/navigation; this
// only places it. The right rail stays on the physical right in RTL, as the
// shell policy requires, so frames are absolute rather than flex order.
import type { NavigationShell } from "@nyc-tron/core/navigation";
import type { Rect } from "@nyc-tron/core/folds";

export interface EdgeInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** Chrome sizes in layout units. Defaults follow platform minimum touch targets. */
export interface ShellMetrics {
  /** Bottom tab bar height above the bottom safe area. */
  readonly tabBarHeight: number;
  /** Navigation rail width inside the right safe area. */
  readonly railWidth: number;
  /** Expanded drawer or sidebar width. */
  readonly drawerWidth: number;
  /** Collapsed Windows drawer width. */
  readonly collapsedDrawerWidth: number;
  /** Web header height. */
  readonly headerHeight: number;
}

export const DEFAULT_SHELL_METRICS: ShellMetrics = Object.freeze({
  tabBarHeight: 56,
  railWidth: 80,
  drawerWidth: 280,
  collapsedDrawerWidth: 48,
  headerHeight: 56,
});

export interface ShellLayout {
  readonly content: Rect;
  /** Null for an unresolved shell: the app keeps its bootstrap chrome. */
  readonly navigation: Rect | null;
  /** Item flow inside the navigation frame. */
  readonly axis: "row" | "column";
  /** Safe-area padding the navigation applies inside its frame. */
  readonly navigationPadding: EdgeInsets;
}

const clamp = (n: number) => Math.max(0, n);

/**
 * Places the content and navigation for `shell` in a `width` x `height`
 * window. Navigation extends into its own safe-area edge and pads its items
 * out of it; content keeps every other safe-area edge for the app to handle.
 * @throws RangeError for nonfinite or negative sizes
 */
export function resolveShellLayout(
  shell: NavigationShell,
  size: { readonly width: number; readonly height: number },
  safeArea: EdgeInsets,
  options: { readonly drawerExpanded?: boolean; readonly metrics?: Partial<ShellMetrics> } = {},
): ShellLayout {
  const { width, height } = size;
  if (![width, height].every(n => Number.isFinite(n) && n >= 0)) {
    throw new RangeError("Invalid shell size");
  }
  const m = { ...DEFAULT_SHELL_METRICS, ...options.metrics };
  const none: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  switch (shell.kind) {
    case "bottom-tabs": {
      const bar = Math.min(height, m.tabBarHeight + safeArea.bottom);
      return {
        content: { x: 0, y: 0, width, height: clamp(height - bar) },
        navigation: { x: 0, y: clamp(height - bar), width, height: bar },
        axis: "row",
        navigationPadding: { top: 0, right: safeArea.right, bottom: safeArea.bottom, left: safeArea.left },
      };
    }
    case "physical-right-rail": {
      const rail = Math.min(width, m.railWidth + safeArea.right);
      return {
        content: { x: 0, y: 0, width: clamp(width - rail), height },
        navigation: { x: clamp(width - rail), y: 0, width: rail, height },
        axis: "column",
        navigationPadding: { top: safeArea.top, right: safeArea.right, bottom: safeArea.bottom, left: 0 },
      };
    }
    case "windows-drawer":
    case "macos-sidebar": {
      const expanded = shell.kind === "macos-sidebar" || options.drawerExpanded !== false;
      const panel = Math.min(width, (expanded ? m.drawerWidth : m.collapsedDrawerWidth) + safeArea.left);
      return {
        content: { x: panel, y: 0, width: clamp(width - panel), height },
        navigation: { x: 0, y: 0, width: panel, height },
        axis: "column",
        navigationPadding: { top: safeArea.top, right: 0, bottom: safeArea.bottom, left: safeArea.left },
      };
    }
    case "web-header": {
      const header = Math.min(height, m.headerHeight + safeArea.top);
      return {
        content: { x: 0, y: header, width, height: clamp(height - header) },
        navigation: { x: 0, y: 0, width, height: header },
        axis: "row",
        navigationPadding: { top: safeArea.top, right: safeArea.right, bottom: 0, left: safeArea.left },
      };
    }
    case "unresolved":
      return { content: { x: 0, y: 0, width, height }, navigation: null, axis: "row", navigationPadding: none };
  }
}

import { useMemo, useRef, type ReactNode } from "react";
import { TapGestureRecognizer, Text, View } from "nitro-ui-renderer";
import type { NavigationShell as Shell } from "@nyc-tron/core/navigation";
import { AccessibleView } from "./AccessibleView.ts";
import { ContentFrameContext } from "./content-frame.ts";
import { resolveShellLayout, type ShellMetrics } from "./shell-layout.ts";
import { useTronNitroTheme } from "./theme.ts";
import { withAlpha } from "./color.ts";
import { useWindowGeometry } from "./useWindowGeometry.ts";

/** One destination. The app's router owns what selecting it does. */
export interface ShellItem {
  readonly key: string;
  readonly label: string;
}

export interface NavigationShellProps {
  /** From `resolveNavigationShell` in `@nyc-tron/core/navigation`, fed the device's verified family. */
  readonly shell: Shell;
  readonly items: readonly ShellItem[];
  /** The router's current destination. The shell never stores its own. */
  readonly selectedKey: string;
  /** Asks the router to navigate. The shell highlights `selectedKey` until the router changes it. */
  readonly onSelect: (key: string) => void;
  /** Windows drawer only. Route- or app-owned. @default true */
  readonly drawerExpanded?: boolean;
  /** Screen-reader name of the navigation container. */
  readonly navigationLabel?: string;
  readonly metrics?: Partial<ShellMetrics>;
  /** The routed content. Stays mounted when the shell kind changes. */
  readonly children: ReactNode;
}

/**
 * The navigation chrome `resolveNavigationShell` chose, drawn with NitroUI
 * views: bottom tabs on an ordinary phone, a rail on the physical right edge
 * of foldables, tablets and headsets (in RTL too), a left drawer on Windows
 * and a sidebar on macOS. Content keeps one mounted subtree across kinds.
 */
export function NavigationShell(props: NavigationShellProps) {
  const { shell, items, selectedKey, drawerExpanded, metrics, children } = props;
  const theme = useTronNitroTheme();
  const geometry = useWindowGeometry();
  const layout = resolveShellLayout(shell, geometry, geometry.safeArea, { drawerExpanded, metrics });
  const select = useRef(props.onSelect);
  select.current = props.onSelect;
  const taps = useMemo(() => new Map<string, TapGestureRecognizer[]>(items.map(item => {
    const recognizer = new TapGestureRecognizer();
    recognizer.onTap = () => select.current(item.key);
    return [item.key, [recognizer]];
  })), [items.map(item => item.key).join("\u0000")]);

  const nav = layout.navigation;
  const pad = layout.navigationPadding;
  const vertical = layout.axis === "column";
  const compactLabels = shell.kind === "windows-drawer" && drawerExpanded === false;
  const rail = shell.kind === "physical-right-rail";
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.colors.surfaceSunken }}>
      <View layout={{
        position: "absolute", left: layout.content.x, top: layout.content.y,
        width: layout.content.width, height: layout.content.height,
      }}>
        <ContentFrameContext.Provider value={layout.content}>{children}</ContentFrameContext.Provider>
      </View>
      {nav ? (
        <AccessibleView
          accessibilityLabel={props.navigationLabel ?? "Navigation"}
          accessibilityRole="region"
          layout={{
            position: "absolute", left: nav.x, top: nav.y, width: nav.width, height: nav.height,
            flexDirection: layout.axis,
            justifyContent: vertical ? "flex-start" : "space-around",
            alignItems: "stretch",
            paddingTop: pad.top + (vertical ? 8 : 0), paddingRight: pad.right,
            paddingBottom: pad.bottom, paddingLeft: pad.left,
            gap: vertical ? 4 : 0,
          }}
          style={{ background: theme.colors.surfaceRaised, borderColor: theme.colors.border }}
        >
          {items.map(item => {
            const selected = item.key === selectedKey;
            return (
              <AccessibleView
                key={item.key}
                accessibilityLabel={item.label}
                accessibilityRole="tab"
                accessibilitySelected={selected}
                onAccessibilityActivate={() => select.current(item.key)}
                gestureRecognizers={taps.get(item.key)}
                layout={{
                  flex: vertical ? undefined : 1,
                  minHeight: 48, minWidth: 48,
                  marginHorizontal: rail ? 4 : vertical ? 8 : 0,
                  paddingHorizontal: rail ? 2 : 8,
                  justifyContent: "center",
                  alignItems: "stretch",
                }}
                style={{
                  cornerRadius: theme.shape.controlRadius,
                  background: selected ? withAlpha(theme.colors.primary, 0.14) : undefined,
                }}
              >
                <Text
                  color={selected ? theme.colors.primary : theme.colors.textMuted}
                  fontWeight={selected ? "semibold" : "regular"}
                  fontSize={compactLabels || rail ? 12 : 13}
                  numberOfLines={1}
                  // The label spans its item, so the item width, not a
                  // measured text width, decides when it truncates.
                  textAlign={vertical && !rail ? "start" : "center"}
                >
                  {compactLabels ? item.label.slice(0, 1) : item.label}
                </Text>
              </AccessibleView>
            );
          })}
        </AccessibleView>
      ) : null}
    </View>
  );
}

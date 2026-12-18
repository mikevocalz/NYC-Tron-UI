"use client";
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentType,
  type ReactNode,
  type Ref,
  type ReactElement,
} from "react";
import {
  BackHandler,
  I18nManager,
  Platform,
  PanResponder,
  Pressable,
  Text,
  View,
  type NativeSyntheticEvent,
  type ViewProps,
} from "react-native";
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";
import {
  AdaptivePaneHost,
  type AdaptivePaneHostProps,
} from "./AdaptivePaneHost.tsx";

type Sidebar = "primary" | "supplementary";
type Destination = Sidebar | "secondary";
type Mode =
  | "automatic"
  | "secondaryOnly"
  | "oneBesideSecondary"
  | "twoBesideSecondary"
  | "oneOverSecondary"
  | "twoOverSecondary"
  | "twoDisplaceSecondary";
type MetricName = "Primary" | "Supplementary" | "Inspector" | "Secondary";
type Metrics = Partial<
  Record<
    | `minimum${MetricName}ColumnWidth`
    | `maximum${Exclude<MetricName, "Secondary">}ColumnWidth`
    | `preferred${MetricName}ColumnWidthOrFraction`,
    number
  >
>;
type Notify<T = Record<string, never>> = (
  event: NativeSyntheticEvent<T>,
) => void;
export interface SplitHostCommands {
  show(column: Destination): void;
  hide(column: Sidebar): void;
}
export interface SplitViewProps
  extends
    ViewProps,
    Pick<
      AdaptivePaneHostProps,
      "container" | "regions" | "features" | "posture" | "includeOcclusions"
    > {
  ref?: Ref<SplitHostCommands>;
  activityEnabled?: boolean;
  horizontalSafeAreaInsets?: "expanded" | "always" | "never";
  columnMetrics?: Metrics;
  topColumnForCollapsing?: Destination;
  showInspector?: boolean;
  onInspectorHide?: Notify;
  onCollapse?: Notify;
  onExpand?: Notify;
  onDisplayModeWillChange?: Notify<{
    currentDisplayMode: Mode;
    nextDisplayMode: Mode;
  }>;
  primaryEdge?: "leading" | "trailing";
  preferredDisplayMode?: Mode;
  preferredSplitBehavior?: "automatic" | "tile" | "overlay" | "displace";
  displayModeButtonVisibility?: "automatic" | "always" | "never";
  showSecondaryToggleButton?: boolean;
  presentsWithGesture?: boolean;
  primaryBackgroundStyle?: "default" | "none" | "sidebar";
  orientation?:
    | "all"
    | "allButUpsideDown"
    | "portrait"
    | "portraitUp"
    | "portraitDown"
    | "landscape"
    | "landscapeLeft"
    | "landscapeRight"
    | "inherit";
  colorScheme?: "inherit" | "dark" | "light";
}
export interface SplitViewColumnProps {
  children?: ReactNode;
  header?: object;
}
export interface SplitViewContentProps {
  header?: object;
  stackIntegration?: boolean;
}
type Navigator = ((props: SplitViewProps) => ReactElement) & {
  Column: ComponentType<SplitViewColumnProps>;
  Content: ComponentType<SplitViewContentProps>;
  Inspector: ComponentType<SplitViewColumnProps>;
};

// Metro resolves these optional peers only for this entry point. The package
// barrel and AdaptiveSplitView remain usable without an Expo installation.
declare function require(id: "expo-router/unstable-split-view"): {
  SplitView: Navigator;
};
declare function require(id: "expo-router"): {
  Slot: ComponentType<{ activityEnabled?: boolean }>;
  router: { canGoBack(): boolean };
};
declare function require(id: "react-native-screens"): {
  Stack: {
    Host: ComponentType<ViewProps & { colorScheme?: string }>;
    Screen: ComponentType<
      ViewProps & { screenKey: string; activityMode: string }
    >;
    HeaderConfig: ComponentType<object>;
  };
};
declare function require(id: "react-native-safe-area-context"): {
  SafeAreaView: ComponentType<ViewProps & { edges: string[] }>;
  SafeAreaProvider: ComponentType<ViewProps>;
};
declare function require(id: "expo-screen-orientation"): {
  OrientationLock: Record<string, number>;
  getPlatformOrientationLockAsync(): Promise<object>;
  lockPlatformAsync(value: object): Promise<void>;
  lockAsync(value: number): Promise<void>;
};
const { SplitView: Expo } = require("expo-router/unstable-split-view");
const { Slot, router } = require("expo-router");
const {
  SafeAreaView,
  SafeAreaProvider,
} = require("react-native-safe-area-context");
const Nested = createContext(false);

function pane(
  content: ReactNode,
  header: object | undefined,
  key: string,
  inset: boolean,
  scheme: SplitViewProps["colorScheme"],
) {
  const body = (
    <SafeAreaView style={{ flex: 1 }} edges={inset ? ["left", "right"] : []}>
      <SafeAreaProvider>{content}</SafeAreaProvider>
    </SafeAreaView>
  );
  if (Platform.OS !== "android" || !header) return body;
  const { Stack } = require("react-native-screens");
  return (
    <Stack.Host colorScheme={scheme}>
      <Stack.Screen screenKey={key} activityMode="attached">
        {body}
        <Stack.HeaderConfig {...header} />
      </Stack.Screen>
    </Stack.Host>
  );
}

function state() {
  return createStore(() => ({
    focus: undefined as Destination | undefined,
    hidden: [] as Sidebar[],
    collapsed: false,
    width: 0,
    dismissed: false,
  }));
}

// Serialize restoration and reacquisition when a layout changes orientation
// during a pending Android bridge call.
let orientationQueue = Promise.resolve();
function useOrientation(value: SplitViewProps["orientation"]) {
  useEffect(() => {
    if (Platform.OS !== "android" || !value || value === "inherit") return;
    const api = require("expo-screen-orientation");
    const key = {
      all: "ALL",
      allButUpsideDown: "DEFAULT",
      portrait: "PORTRAIT",
      portraitUp: "PORTRAIT_UP",
      portraitDown: "PORTRAIT_DOWN",
      landscape: "LANDSCAPE",
      landscapeLeft: "LANDSCAPE_LEFT",
      landscapeRight: "LANDSCAPE_RIGHT",
    }[value];
    let before: object | undefined;
    let mounted = true;
    orientationQueue = orientationQueue
      .then(async () => {
        if (!mounted) return;
        before = await api.getPlatformOrientationLockAsync();
        if (mounted) await api.lockAsync(api.OrientationLock[key]);
      })
      .catch((error) =>
        console.warn("SplitView orientation unavailable", error),
      );
    return () => {
      mounted = false;
      orientationQueue = orientationQueue
        .then(async () => {
          if (before) await api.lockPlatformAsync(before);
        })
        .catch((error) =>
          console.warn("SplitView could not restore orientation", error),
        );
    };
  }, [value]);
}

function AndroidSplit({
  ref,
  children,
  activityEnabled,
  topColumnForCollapsing = "secondary",
  horizontalSafeAreaInsets = "expanded",
  columnMetrics: metrics = {},
  onCollapse,
  onExpand,
  onDisplayModeWillChange,
  onInspectorHide,
  showInspector,
  primaryEdge,
  preferredDisplayMode,
  preferredSplitBehavior,
  colorScheme,
  displayModeButtonVisibility,
  showSecondaryToggleButton,
  presentsWithGesture,
  primaryBackgroundStyle,
  orientation,
  style,
  onLayout,
  ...host
}: SplitViewProps) {
  if (useContext(Nested)) throw new Error("SplitView cannot be nested");
  useOrientation(orientation);
  const columns: SplitViewColumnProps[] = [];
  let content: SplitViewContentProps | undefined;
  let inspector: SplitViewColumnProps | undefined;
  for (const child of Children.toArray(children)) {
    if (!isValidElement<SplitViewColumnProps & SplitViewContentProps>(child))
      continue;
    if (child.type === Expo.Column) columns.push(child.props);
    else if (child.type === Expo.Content && !content) content = child.props;
    else if (child.type === Expo.Inspector && !inspector)
      inspector = child.props;
    else if (child.type === Expo.Content || child.type === Expo.Inspector)
      throw new Error(
        "Only one SplitView.Content and one SplitView.Inspector are supported",
      );
    else console.warn("Ignoring unsupported SplitView child");
  }
  if (columns.length > 2)
    throw new Error("SplitView supports at most two sidebars");
  const [first, second] = columns;
  const local = useRef<ReturnType<typeof state> | null>(null);
  const store = (local.current ??= state());
  const { focus, hidden, collapsed, width, dismissed } = useStore(store);
  useEffect(() => {
    store.setState({ focus: undefined, hidden: [] });
  }, [store, topColumnForCollapsing, preferredDisplayMode, columns.length]);
  const current = focus ?? topColumnForCollapsing;
  const right = !!I18nManager.isRTL !== (primaryEdge === "trailing");
  const inset =
    horizontalSafeAreaInsets === "always" ||
    (horizontalSafeAreaInsets === "expanded" && !collapsed);
  const commands: SplitHostCommands = {
    show(column) {
      if (
        (column === "supplementary" && !second) ||
        (column === "primary" && !first)
      )
        return;
      store.setState((s) => ({
        focus: column,
        hidden: s.hidden.filter((x) => x !== column),
      }));
    },
    hide(column) {
      store.setState((s) => ({
        hidden: [...new Set([...s.hidden, column])],
        focus: "secondary",
      }));
    },
  };
  useImperativeHandle(ref, () => commands, [store, !!first, !!second]);
  const visible = !!(inspector && showInspector && !dismissed);
  const wasVisible = useRef(false);
  function emit<T>(callback: Notify<T> | undefined, nativeEvent: T) {
    callback?.({
      nativeEvent,
      timeStamp: Date.now(),
    } as NativeSyntheticEvent<T>);
  }
  useEffect(() => {
    if (!showInspector && dismissed) store.setState({ dismissed: false });
    if (wasVisible.current && !visible) emit(onInspectorHide, {});
    wasVisible.current = visible;
  }, [visible, showInspector, dismissed, onInspectorHide, store]);
  useEffect(() => {
    if (!collapsed || visible || !first || current === "primary") return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) return false;
      store.setState({
        focus: current === "secondary" && second ? "supplementary" : "primary",
        hidden: [],
      });
      return true;
    });
    return () => back.remove();
  }, [collapsed, visible, !!first, !!second, current, store]);
  const lastMode = useRef<Mode | undefined>(undefined);
  const mode = preferredDisplayMode ?? "automatic";
  const behavior = mode.endsWith("OverSecondary")
    ? "overlay"
    : mode === "twoDisplaceSecondary"
      ? "displace"
      : preferredSplitBehavior === "overlay" ||
          preferredSplitBehavior === "displace"
        ? preferredSplitBehavior
        : "tile";
  const available = host.container?.width ?? width;
  function sizes(key: Exclude<MetricName, "Secondary">, present: boolean) {
    const minWidth = metrics[`minimum${key}ColumnWidth`] ?? 260;
    const max = Math.max(
      minWidth,
      metrics[`maximum${key}ColumnWidth`] ?? Infinity,
    );
    const value = metrics[`preferred${key}ColumnWidthOrFraction`] ?? 320;
    return {
      present,
      minWidth,
      preferredWidth: Math.min(
        max,
        Math.max(minWidth, value <= 1 ? value * available : value),
      ),
    };
  }
  const showFirst =
    !!first &&
    !hidden.includes("primary") &&
    (mode !== "secondaryOnly" || focus === "primary");
  const showSecond =
    !!second &&
    !hidden.includes("supplementary") &&
    (focus === "supplementary" ||
      !(mode === "secondaryOnly" || mode.startsWith("one")));
  const detailSize = { minWidth: metrics.minimumSecondaryColumnWidth ?? 320 };
  const paneSize = sizes("Primary", showFirst);
  const secondary = metrics.preferredSecondaryColumnWidthOrFraction;
  if (
    secondary &&
    available &&
    !metrics.preferredPrimaryColumnWidthOrFraction &&
    !showSecond
  ) {
    const requested = secondary <= 1 ? secondary * available : secondary;
    paneSize.preferredWidth = Math.max(
      paneSize.minWidth,
      Math.min(
        metrics.maximumPrimaryColumnWidth ?? Infinity,
        available - requested,
      ),
    );
  }
  const inspectorSize = sizes("Inspector", !!inspector);
  const presentation = {
    rtl: !!I18nManager.isRTL,
    hasSidebar: !!first,
    supplementaryMinimum: showSecond
      ? sizes("Supplementary", true).minWidth
      : undefined,
    inspectorMinimum: inspectorSize.minWidth,
    primaryBackground: primaryBackgroundStyle,
    behavior,
  } as const;
  const toggle = () => {
    if (!showFirst || (collapsed && current !== "primary"))
      commands.show("primary");
    else commands.hide("primary");
  };
  const gestures = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (event, gesture) => {
      if (
        !first ||
        visible ||
        (showFirst && !collapsed) ||
        presentsWithGesture === false ||
        Math.abs(gesture.dy) >= Math.abs(gesture.dx)
      )
        return false;
      const x = event.nativeEvent.locationX - gesture.dx;
      const distance = right ? available - x : x;
      return (
        distance >= 0 &&
        distance < 24 &&
        (right ? -gesture.dx : gesture.dx) > 12
      );
    },
    onPanResponderRelease: (_, gesture) => {
      if ((right ? -gesture.dx : gesture.dx) > 32) commands.show("primary");
    },
  });
  const showToggle =
    !!first &&
    !visible &&
    displayModeButtonVisibility !== "never" &&
    (displayModeButtonVisibility === "always" ||
      showSecondaryToggleButton ||
      hidden.includes("primary"));

  const scene = <Slot activityEnabled={activityEnabled} />;
  const detail = content?.stackIntegration
    ? scene
    : pane(scene, content?.header, "secondary", inset, colorScheme);
  const sidebar = sizes("Supplementary", showSecond);
  const inner = second ? (
    <AdaptivePaneHost
      style={{ flex: 1 }}
      isRTL={right}
      presentation={{
        ...presentation,
        behavior: behavior === "displace" ? "displace" : "tile",
      }}
      master={pane(
        second.children,
        second.header,
        "supplementary",
        inset,
        colorScheme,
      )}
      masterConfig={sidebar}
      compactPrimary={showSecond && current === "supplementary"}
      detail={detail}
      detailConfig={detailSize}
    />
  ) : (
    detail
  );
  if (!first && !inspector) return scene;
  return (
    <Nested.Provider value={true}>
      <View style={[{ flex: 1 }, style]} {...gestures.panHandlers}>
        <AdaptivePaneHost
          {...host}
          style={{ flex: 1 }}
          isRTL={right}
          presentation={presentation}
          onDismissMaster={() => commands.hide("primary")}
          onLayout={(event) => {
            store.setState({ width: event.nativeEvent.layout.width });
            onLayout?.(event);
          }}
          master={
            first &&
            pane(first.children, first.header, "primary", inset, colorScheme)
          }
          masterConfig={paneSize}
          compactPrimary={showFirst && current === "primary"}
          detail={inner}
          detailConfig={detailSize}
          inspector={
            inspector &&
            pane(inspector.children, undefined, "inspector", inset, colorScheme)
          }
          inspectorConfig={inspectorSize}
          inspectorOpen={visible}
          onDismissInspector={() => store.setState({ dismissed: true })}
          onPlanChange={(plan) => {
            const single =
              plan.arrangement === "single" &&
              Math.max(...plan.regions.map((region) => region.width), 0) <
                paneSize.minWidth + detailSize.minWidth;
            const two =
              showSecond &&
              plan.detail.rect.width >= sidebar.minWidth + detailSize.minWidth;
            const next: Mode =
              plan.arrangement === "single"
                ? "secondaryOnly"
                : plan.master.placement === "overlay"
                  ? two
                    ? "twoOverSecondary"
                    : "oneOverSecondary"
                  : two
                    ? behavior === "displace"
                      ? "twoDisplaceSecondary"
                      : "twoBesideSecondary"
                    : "oneBesideSecondary";
            if (lastMode.current && next !== lastMode.current)
              emit(onDisplayModeWillChange, {
                currentDisplayMode: lastMode.current,
                nextDisplayMode: next,
              });
            if (lastMode.current && single !== store.getState().collapsed)
              emit(single ? onCollapse : onExpand, {});
            lastMode.current = next;
            store.setState({ collapsed: single });
          }}
        />
        {showToggle && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle sidebar"
            onPress={toggle}
            style={{
              position: "absolute",
              top: 0,
              [right ? "right" : "left"]: 0,
              minWidth: 44,
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
              zIndex: 5,
            }}
          >
            <Text {...{ className: "text-foreground" }}>◫</Text>
          </Pressable>
        )}
      </View>
    </Nested.Provider>
  );
}

// Keep the exact Expo navigator and child identities for native route discovery.
export const SplitView: Navigator =
  Platform.OS === "ios"
    ? Expo
    : Object.assign(AndroidSplit, {
        Column: Expo.Column,
        Content: Expo.Content,
        Inspector: Expo.Inspector,
      });

import { presentSplit, type Presentation } from "./split-presentation.ts";
import { useEffect, useRef, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Pressable,
  Text,
  View,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import {
  DEFAULT_PANE_HOST_LABELS,
  describePaneLayout,
  resolvePanePlan,
  type PaneHostLabels,
  type PanePlanInput,
  type PanePlan,
} from "@nyc-tron/core/pane-plan";
import {
  foldFeaturesFromRegions,
  foldPostureFromRegions,
  type FoldFeature,
  type Rect,
  type ReservedRegion,
} from "@nyc-tron/core/folds";

type Size = { width: number; height: number };
type Master = PanePlanInput["master"];
type Detail = PanePlanInput["detail"];
type Inspector = NonNullable<PanePlanInput["inspector"]>;

export interface AdaptivePaneHostProps extends Omit<ViewProps, "children"> {
  /** Master/Detail/Inspector are stable React children, not route owners. */
  readonly master: ReactNode;
  readonly detail: ReactNode;
  readonly inspector?: ReactNode;
  readonly masterConfig: Omit<Master, "openOnCompact">;
  readonly detailConfig: Detail;
  readonly inspectorConfig?: Omit<Inspector, "open">;
  /** Display the full master in place of detail on single-pane plans. */
  readonly presentation?: Presentation;
  readonly compactPrimary?: boolean;
  readonly masterOpenOnCompact?: boolean;
  readonly inspectorOpen?: boolean;
  readonly onDismissMaster?: () => void;
  readonly onDismissInspector?: () => void;
  readonly posture?: PanePlanInput["posture"];
  readonly isRTL?: boolean;
  /**
   * Required for any nonempty hardware features. This is the actual pane-host
   * bounding rect in window-space logical units, including x/y origin.
   * Never pass the full app window when the host occupies only one column.
   */
  readonly container?: Rect;
  readonly features?: readonly FoldFeature[];
  /**
   * Reserved regions straight from `useReservedRegions()` in
   * `@nyc-tron/reserved-regions` (or a ReservedRegionsOverride). Used when
   * `features` is not passed: divisions become fold features, and a
   * half-opened separating fold sets the posture unless `posture` is passed.
   * Window-space, like `container`, so a nonempty list needs `container` too.
   */
  readonly regions?: readonly ReservedRegion[];
  /** Also treat active camera occlusion regions as unusable area. Default false. */
  readonly includeOcclusions?: boolean;
  readonly className?: string;
  readonly masterClassName?: string;
  readonly detailClassName?: string;
  readonly inspectorClassName?: string;
  /** Pane names read by screen readers and the close buttons. The app supplies translations. */
  readonly labels?: Partial<PaneHostLabels>;
  readonly onPlanChange?: (plan: PanePlan) => void;
}

function css(...values: Array<string | false | undefined>) {
  return values.filter(Boolean).join(" ");
}
function rectStyle(rect: Rect): ViewStyle {
  return {
    position: "absolute",
    left: rect.x,
    top: rect.y,
    width: rect.width,
    height: rect.height,
  };
}
export function AdaptivePaneHost({
  presentation,
  master,
  detail,
  inspector,
  masterConfig,
  detailConfig,
  inspectorConfig,
  compactPrimary = false,
  masterOpenOnCompact = false,
  inspectorOpen = false,
  onDismissMaster,
  onDismissInspector,
  posture: postureProp,
  isRTL = false,
  container,
  features: featuresProp,
  regions,
  includeOcclusions = false,
  className,
  masterClassName,
  detailClassName,
  inspectorClassName,
  labels: labelsProp,
  onPlanChange,
  onLayout,
  style,
  ...rest
}: AdaptivePaneHostProps) {
  const labels = { ...DEFAULT_PANE_HOST_LABELS, ...labelsProp };
  const sizeStore = useRef<StoreApi<Size> | null>(null);
  if (!sizeStore.current)
    sizeStore.current = createStore<Size>(() => ({ width: 0, height: 0 }));
  const store = sizeStore.current;
  const width = useStore(store, (state) => state.width);
  const height = useStore(store, (state) => state.height);

  const features =
    featuresProp ??
    (regions ? foldFeaturesFromRegions(regions, { includeOcclusions }) : []);
  const posture =
    postureProp ?? (regions ? foldPostureFromRegions(regions) : "flat");
  // A flat, non-separating crease changes no region (resolveUsableRegions
  // skips it), so only features that cut or occlude need window coordinates.
  if (
    features.some((f) => f.separating || f.occlusion === "full") &&
    !container
  ) {
    throw new Error(
      "AdaptivePaneHost requires window-space container coordinates with fold features",
    );
  }
  const bounds = container ?? { x: 0, y: 0, width, height };
  const ready = bounds.width > 0 && bounds.height > 0;
  const resolved: PanePlan | null = ready
    ? resolvePanePlan({
        container: bounds,
        features,
        posture,
        isRTL,
        master: {
          ...masterConfig,
          openOnCompact: !compactPrimary && masterOpenOnCompact,
        },
        detail: detailConfig,
        inspector: inspectorConfig
          ? { ...inspectorConfig, open: inspectorOpen }
          : undefined,
      })
    : null;

  const plan =
    resolved && presentation
      ? presentSplit(resolved, presentation, detailConfig.minWidth)
      : resolved;
  const onPlanChangeRef = useRef(onPlanChange);
  onPlanChangeRef.current = onPlanChange;
  const planKey = plan
    ? JSON.stringify([plan, presentation?.supplementaryMinimum])
    : "";
  // Notify only after React commits geometry; never set parent state in render.
  useEffect(() => {
    if (plan) onPlanChangeRef.current?.(plan);
  }, [planKey]);
  const measured = (
    event: Parameters<NonNullable<ViewProps["onLayout"]>>[0],
  ) => {
    const next = event.nativeEvent.layout;
    if (
      Number.isFinite(next.width) &&
      Number.isFinite(next.height) &&
      next.width >= 0 &&
      next.height >= 0 &&
      (next.width !== store.getState().width ||
        next.height !== store.getState().height)
    ) {
      store.setState({ width: next.width, height: next.height });
    }
    onLayout?.(event);
  };

  // Visibility, covering, modality and dismissal follow the rules shared with
  // the nitro-ui host (@nyc-tron/core/pane-plan describePaneLayout). A compact
  // master overlay or an inspector sheet (or an overlay inspector at least as
  // wide as the detail pane) covers the detail pane, so screen readers must
  // not reach the content behind it.
  const layout = plan
    ? describePaneLayout(plan, {
        hasInspector: Boolean(inspector),
        canDismissMaster: Boolean(onDismissMaster),
        canDismissInspector: Boolean(onDismissInspector),
        isRTL,
      })
    : null;
  // compactPrimary shows the master in the detail frame on single-pane plans.
  const primaryOnly =
    compactPrimary && (!plan || plan.arrangement === "single");
  const masterVisible = primaryOnly || Boolean(layout?.master.visible);
  const inspectorVisible = Boolean(layout?.inspector.visible);
  const isMasterOverlay = plan?.master.placement === "overlay";
  const isInspectorModal = Boolean(layout?.inspector.modal);
  const detailCovered = Boolean(layout?.detail.covered);
  const dismissTop =
    layout?.dismissTarget === "inspector"
      ? onDismissInspector
      : layout?.dismissTarget === "master"
        ? onDismissMaster
        : undefined;
  const dismissRef = useRef(dismissTop);
  dismissRef.current = dismissTop;
  const backActive = Boolean(dismissTop);
  useEffect(() => {
    if (!backActive) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        dismissRef.current?.();
        return true;
      },
    );
    return () => subscription.remove();
  }, [backActive]);
  const motion = useRef<Animated.Value | null>(null);
  if (presentation && !motion.current) motion.current = new Animated.Value(1);
  const progress = motion.current;
  const Pane = Animated?.View ?? View;
  useEffect(() => {
    if (!progress || !presentation || !inspectorVisible) return;
    let active = true;
    progress.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!active) return;
        if (reduced) progress.setValue(1);
        else
          Animated.timing(progress, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }).start();
      })
      .catch(() => progress.setValue(1));
    return () => {
      active = false;
      progress.stopAnimation();
    };
  }, [!!presentation, inspectorVisible, progress]);
  const dir = (presentation?.rtl ?? isRTL) ? "rtl" : "ltr";
  const paneRoot: ViewStyle = { direction: dir, flex: 1 };
  const content = (
    child: ReactNode,
    label: string,
    classes: string | undefined,
    position: ViewStyle,
    visible: boolean,
    rank: number,
    a11yHidden = !visible,
    modal = false,
    dismiss?: () => void,
    closeLabel?: string,
    closeEdge: "left" | "right" = "right",
  ) => (
    <Pane
      accessibilityLabel={label}
      accessibilityViewIsModal={modal}
      onAccessibilityEscape={visible && !a11yHidden ? dismiss : undefined}
      accessibilityElementsHidden={a11yHidden}
      importantForAccessibility={a11yHidden ? "no-hide-descendants" : "auto"}
      pointerEvents={visible && !a11yHidden ? "auto" : "none"}
      {...{
        className: css(
          "overflow-hidden",
          rank === 3 && presentation?.primaryBackground === "none"
            ? ""
            : "bg-surface-raised",
          classes,
        ),
      }}
      style={[
        position,
        { zIndex: rank, display: visible ? "flex" : "none" },
        paneRoot,
        progress && presentation && rank === 4 && plan && plan.regions.length > 1
          ? { opacity: progress }
          : progress && presentation && rank === 4 && plan
            ? {
                transform: [
                  {
                    translateX: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [
                        (plan.inspector.edge === "left" ? -1 : 1) *
                          plan.inspector.rect.width,
                        0,
                      ],
                    }),
                  },
                ],
              }
            : undefined,
      ]}
    >
      {child}
      {visible && !a11yHidden && dismiss && closeLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={dismiss}
          // Dismissal must be inside the modal accessibility subtree.
          style={{
            position: "absolute",
            zIndex: 1,
            top: 4,
            [closeEdge]: 4,
            minWidth: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.12)",
          }}
        >
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            ×
          </Text>
        </Pressable>
      ) : null}
    </Pane>
  );

  return (
    <View
      {...rest}
      onLayout={measured}
      {...{ className: css("flex-1", className) }}
      // Physical positions remain LTR; content restores RTL independently.
      style={[
        { position: "relative", direction: "ltr", overflow: "hidden" },
        style,
      ]}
    >
      {content(
        detail,
        labels.detail,
        detailClassName,
        plan
          ? rectStyle(plan.detail.rect)
          : { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
        !primaryOnly,
        1,
        primaryOnly || detailCovered,
      )}
      {isMasterOverlay && plan ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labels.closeMaster}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={onDismissMaster}
          disabled={!onDismissMaster}
          style={{
            ...rectStyle(plan.detail.rect),
            zIndex: 2,
            backgroundColor: "rgba(0,0,0,0.18)",
          }}
        />
      ) : null}
      {content(
        master,
        labels.master,
        masterClassName,
        plan
          ? rectStyle(primaryOnly ? plan.detail.rect : plan.master.rect)
          : { position: "absolute", inset: 0 },
        masterVisible,
        3,
        !masterVisible || isInspectorModal,
        isMasterOverlay && !isInspectorModal,
        isMasterOverlay ? onDismissMaster : undefined,
        labels.closeMaster,
        isRTL ? "left" : "right",
      )}
      {inspector
        ? content(
            inspector,
            labels.inspector,
            inspectorClassName,
            plan ? rectStyle(plan.inspector.rect) : { display: "none" },
            inspectorVisible,
            4,
            !inspectorVisible,
            isInspectorModal,
            onDismissInspector,
            labels.closeInspector,
            plan?.inspector.edge,
          )
        : null}
    </View>
  );
}

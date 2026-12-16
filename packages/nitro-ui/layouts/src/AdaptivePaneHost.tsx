import { useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { TapGestureRecognizer, Text, View } from "nitro-ui-renderer";
import { resolvePanePlan, type PanePlan, type PanePlanInput } from "@nyc-tron/core/pane-plan";
import {
  foldFeaturesFromRegions, foldPostureFromRegions,
  type FoldFeature, type Rect, type ReservedRegion,
} from "@nyc-tron/core/folds";
import { AccessibleView } from "./AccessibleView.ts";
import { describePaneLayout, type PaneLayer, type PaneLayout } from "./pane-layout.ts";
import { useTronNitroTheme } from "./theme.ts";
import { withAlpha } from "./color.ts";
import { useWindowGeometry } from "./useWindowGeometry.ts";
import { ContentFrameContext } from "./content-frame.ts";

type Master = PanePlanInput["master"];
type Detail = PanePlanInput["detail"];
type Inspector = NonNullable<PanePlanInput["inspector"]>;

/** Pane names read by screen readers and the close buttons. The app supplies translations. */
export interface PaneHostLabels {
  readonly master: string;
  readonly detail: string;
  readonly inspector: string;
  readonly closeMaster: string;
  readonly closeInspector: string;
}

export const DEFAULT_PANE_HOST_LABELS: PaneHostLabels = Object.freeze({
  master: "Master pane",
  detail: "Detail pane",
  inspector: "Inspector pane",
  closeMaster: "Close master pane",
  closeInspector: "Close inspector",
});

export interface AdaptivePaneHostProps {
  /** Master/Detail/Inspector are stable React children, not route owners. */
  readonly master: ReactNode;
  readonly detail: ReactNode;
  readonly inspector?: ReactNode;
  readonly masterConfig: Omit<Master, "openOnCompact">;
  readonly detailConfig: Detail;
  readonly inspectorConfig?: Omit<Inspector, "open">;
  /** Route-owned: whether a compact master shows as an overlay. */
  readonly masterOpenOnCompact?: boolean;
  /** Route-owned: whether the inspector is open. */
  readonly inspectorOpen?: boolean;
  readonly onDismissMaster?: () => void;
  readonly onDismissInspector?: () => void;
  readonly posture?: PanePlanInput["posture"];
  readonly isRTL?: boolean;
  /**
   * The host's window-space frame. Defaults to the content frame of an
   * enclosing NavigationShell, else the whole NitroUI root. Pass the real
   * frame when the host fills neither.
   */
  readonly container?: Rect;
  /** Hardware fold features in window space. Overrides `regions`. */
  readonly features?: readonly FoldFeature[];
  /** Regions from {@linkcode useReservedRegions}; divisions become fold features. */
  readonly regions?: readonly ReservedRegion[];
  /** Also treat active camera occlusions as unusable area. @default false */
  readonly includeOcclusions?: boolean;
  readonly labels?: Partial<PaneHostLabels>;
  /** Called after each committed plan change. */
  readonly onPlanChange?: (plan: PanePlan) => void;
  /**
   * Called after each committed layout change. Wire `layout.dismissTarget`
   * to the focused screen's `onAndroidBackPress` so Back closes the top pane.
   */
  readonly onLayoutChange?: (layout: PaneLayout) => void;
}

function tap(action: () => void): TapGestureRecognizer[] {
  const recognizer = new TapGestureRecognizer();
  recognizer.onTap = () => action();
  return [recognizer];
}

/**
 * Master/Detail/Inspector for NitroUI, planned by `resolvePanePlan` from
 * `@nyc-tron/core/pane-plan`, the same planner as the React Native host.
 * Every pane stays mounted through folds, resizes and posture changes;
 * placement only moves frames. Panes never cross a separating hinge.
 */
export function AdaptivePaneHost(props: AdaptivePaneHostProps) {
  const {
    master, detail, inspector, masterConfig, detailConfig, inspectorConfig,
    masterOpenOnCompact = false, inspectorOpen = false, onDismissMaster, onDismissInspector,
    posture: postureProp, isRTL = false, container, features: featuresProp, regions,
    includeOcclusions = false, onPlanChange, onLayoutChange,
  } = props;
  const labels = { ...DEFAULT_PANE_HOST_LABELS, ...props.labels };
  const theme = useTronNitroTheme();
  const geometry = useWindowGeometry();
  const contentFrame = useContext(ContentFrameContext);
  const features = featuresProp ??
    (regions ? foldFeaturesFromRegions(regions, { includeOcclusions }) : []);
  const posture = postureProp ?? (regions ? foldPostureFromRegions(regions) : "flat");
  const bounds = container ?? contentFrame ?? { x: 0, y: 0, width: geometry.width, height: geometry.height };
  const ready = bounds.width > 0 && bounds.height > 0;
  const plan: PanePlan | null = ready ? resolvePanePlan({
    container: bounds, features, posture, isRTL,
    master: { ...masterConfig, openOnCompact: masterOpenOnCompact },
    detail: detailConfig,
    inspector: inspectorConfig ? { ...inspectorConfig, open: inspectorOpen } : undefined,
  }) : null;
  const layout = plan ? describePaneLayout(plan, {
    hasInspector: inspector !== undefined,
    canDismissMaster: onDismissMaster !== undefined,
    canDismissInspector: onDismissInspector !== undefined,
    isRTL,
  }) : null;

  const callbacks = useRef({ onPlanChange, onLayoutChange });
  callbacks.current = { onPlanChange, onLayoutChange };
  const key = plan && layout ? JSON.stringify([plan, layout]) : "";
  useEffect(() => {
    if (!plan || !layout) return;
    callbacks.current.onPlanChange?.(plan);
    callbacks.current.onLayoutChange?.(layout);
  }, [key]);

  const dismiss = useRef({ onDismissMaster, onDismissInspector });
  dismiss.current = { onDismissMaster, onDismissInspector };
  const scrimTap = useMemo(() => tap(() => dismiss.current.onDismissMaster?.()), []);
  const closeMasterTap = useMemo(() => tap(() => dismiss.current.onDismissMaster?.()), []);
  const closeInspectorTap = useMemo(() => tap(() => dismiss.current.onDismissInspector?.()), []);

  const pane = (layer: PaneLayer | undefined, child: ReactNode, label: string,
    closeLabel?: string, close?: TapGestureRecognizer[], onClose?: () => void) => {
    const rect = layer?.rect ?? { x: 0, y: 0, width: 0, height: 0 };
    const shown = Boolean(layer?.visible);
    const interactive = shown && !layer?.covered;
    return (
      <AccessibleView
        accessibilityLabel={label}
        accessibilityRole="region"
        accessibilityElementsHidden={!interactive}
        accessibilityViewIsModal={Boolean(interactive && layer?.modal)}
        onAccessibilityEscape={interactive && layer?.closable ? onClose : undefined}
        isUserInteractionEnabled={interactive}
        layout={{
          position: "absolute", left: rect.x, top: rect.y, width: rect.width, height: rect.height,
          overflow: "hidden",
        }}
        style={{ opacity: shown ? 1 : 0, background: theme.colors.surfaceRaised }}
      >
        {child}
        {interactive && layer?.closable && closeLabel && close ? (
          <AccessibleView
            accessibilityLabel={closeLabel}
            accessibilityRole="button"
            onAccessibilityActivate={onClose}
            gestureRecognizers={close}
            layout={{
              position: "absolute", top: 4, [layer.closeEdge]: 4, minWidth: 44, minHeight: 44,
              alignItems: "center", justifyContent: "center",
            }}
            style={{ cornerRadius: 22, background: withAlpha(theme.colors.text, 0.12) }}
          >
            <Text color={theme.colors.text} fontSize={20}>×</Text>
          </AccessibleView>
        ) : null}
      </AccessibleView>
    );
  };

  // Children render in rank order: detail, scrim, master, inspector. Frames
  // are physical; RTL only changes which side the plan puts panes on.
  return (
    <View layout={{ flex: 1, overflow: "hidden" }}>
      {pane(layout?.detail, detail, labels.detail)}
      {layout?.scrim ? (
        <View
          gestureRecognizers={scrimTap}
          isUserInteractionEnabled={onDismissMaster !== undefined}
          layout={{
            position: "absolute", left: layout.scrim.x, top: layout.scrim.y,
            width: layout.scrim.width, height: layout.scrim.height,
          }}
          style={{ background: withAlpha(theme.colors.text, 0.18) }}
        />
      ) : null}
      {pane(layout?.master, master, labels.master, labels.closeMaster, closeMasterTap, onDismissMaster)}
      {inspector !== undefined
        ? pane(layout?.inspector, inspector, labels.inspector, labels.closeInspector, closeInspectorTap, onDismissInspector)
        : null}
    </View>
  );
}

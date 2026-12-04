// Plan -> what each pane shows. Pure and free of renderer imports so the
// same rules run under node tests. Matches @nyc-tron/panes AdaptivePaneHost:
// a compact master overlay or a full-width inspector sheet covers the detail
// pane, a covered pane is hidden from screen readers, and the topmost dismissible
// layer owns Back and the VoiceOver escape gesture.
import type { PanePlan } from "@nyc-tron/core/pane-plan";
import type { Rect } from "@nyc-tron/core/folds";

export type PaneId = "detail" | "master" | "inspector";

/** One pane's frame and interaction state. */
export interface PaneLayer {
  readonly id: PaneId;
  /**
   * Host-local frame. A hidden pane keeps the plan's frame so its children
   * keep their size and state; `visible` decides whether it shows.
   */
  readonly rect: Rect;
  /** Mounted children stay mounted either way; this only shows or hides them. */
  readonly visible: boolean;
  /** Hidden from assistive technology and touch (covered or not shown). */
  readonly covered: boolean;
  /** Keeps screen-reader focus inside while shown. */
  readonly modal: boolean;
  /** Painting order: higher draws above lower. */
  readonly rank: number;
  /** Shows a close button inside the pane. */
  readonly closable: boolean;
  /** Physical edge for that close button. */
  readonly closeEdge: "left" | "right";
}

export interface PaneLayout {
  readonly detail: PaneLayer;
  readonly master: PaneLayer;
  readonly inspector: PaneLayer;
  /** Dimmed area under a compact master overlay; tapping it dismisses the master. */
  readonly scrim: Rect | null;
  /** The layer Back, Escape and the screen-reader escape gesture dismiss. */
  readonly dismissTarget: "master" | "inspector" | null;
}

export interface DescribePaneLayoutOptions {
  /** An inspector child exists. Without one, the inspector layer never shows. */
  readonly hasInspector: boolean;
  readonly canDismissMaster: boolean;
  readonly canDismissInspector: boolean;
  readonly isRTL?: boolean;
}

/** Turns a resolved {@linkcode PanePlan} into per-pane frames and accessibility state. */
export function describePaneLayout(plan: PanePlan, options: DescribePaneLayoutOptions): PaneLayout {
  const masterVisible = plan.master.placement !== "hidden";
  const inspectorVisible = options.hasInspector && plan.inspector.placement !== "closed";
  const masterOverlay = plan.master.placement === "overlay";
  // An overlay as wide as the detail pane hides it as fully as a sheet does,
  // so screen readers treat both the same way.
  const inspectorSheet = inspectorVisible && (plan.inspector.placement === "contained-sheet" ||
    plan.inspector.rect.width >= plan.detail.rect.width);
  const inspectorModal = inspectorVisible && (inspectorSheet || masterOverlay);
  const detailCovered = masterOverlay || inspectorSheet;
  const dismissTarget = inspectorVisible && options.canDismissInspector ? "inspector"
    : !inspectorVisible && masterOverlay && options.canDismissMaster ? "master" : null;
  return {
    detail: {
      id: "detail", rect: plan.detail.rect, visible: true, covered: detailCovered,
      modal: false, rank: 1, closable: false, closeEdge: "right",
    },
    master: {
      id: "master", rect: plan.master.rect, visible: masterVisible,
      covered: !masterVisible || inspectorModal, modal: masterOverlay && !inspectorModal, rank: 3,
      closable: masterOverlay && !inspectorModal && options.canDismissMaster,
      closeEdge: options.isRTL ? "left" : "right",
    },
    inspector: {
      id: "inspector", rect: plan.inspector.rect, visible: inspectorVisible,
      covered: !inspectorVisible, modal: inspectorModal, rank: 4,
      closable: inspectorVisible && options.canDismissInspector,
      closeEdge: plan.inspector.edge,
    },
    scrim: masterOverlay ? plan.detail.rect : null,
    dismissTarget,
  };
}

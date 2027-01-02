import type { ViroHandJoints, ViroHandUpdateEvent } from "@reactvision/react-viro";
import type { SpatialPanelRef } from "@nyc-tron/openui-spatial/session";
import { spatialIdSchema } from "@nyc-tron/openui-spatial/schema";
import { validVector } from "./layout.ts";

type Vec3 = [number, number, number];

/** Must describe the active runtime input path, not a model-proposed capability. */
export type ViroPanelInputBackend = "openxr" | "visionos" | "touch" | "unknown";
export type ViroPanelInputKind = "gaze" | "hand-or-controller" | "hand" | "touch" | "unknown";

export interface SpatialPanelInputEvent {
  /** Passive pointer focus is not a selection or command. */
  type: "focus" | "blur" | "select";
  target: SpatialPanelRef;
  input: ViroPanelInputKind;
  sourceId: number | null;
  side?: "left" | "right";
  /** Native reported hit position, when finite. Never inferred from placement or gaze direction. */
  position?: Vec3;
}

export interface PanelInputContext {
  target: SpatialPanelRef;
  backend: ViroPanelInputBackend;
  emit: (event: SpatialPanelInputEvent) => void;
}

type Source = Pick<SpatialPanelInputEvent, "input" | "sourceId" | "side">;

// Pinned Viro 3.6.0 fork: components/Types/ViroUtils.ts ViroEventSource
// and VROInputType.h. These input codes are not public JS exports. In
// OpenXR the same left/right primary codes deliberately represent both
// controller triggers and hand pinches. VisionOS uses its own hand-ray codes.
const EYE_GAZE = 12;
function sourceFor(backend: ViroPanelInputBackend, source: unknown, gaze: boolean): Source {
  const sourceId = typeof source === "number" && Number.isSafeInteger(source) && source >= 0 ? source : null;
  if (gaze) return { sourceId, input: "gaze" };
  if (backend === "openxr" && (sourceId === 1 || sourceId === 4)) {
    return { sourceId, input: "hand-or-controller", side: sourceId === 1 ? "right" : "left" };
  }
  if (backend === "visionos" && (sourceId === 1 || sourceId === 2)) {
    return { sourceId, input: "hand", side: sourceId === 1 ? "right" : "left" };
  }
  return { sourceId, input: backend === "touch" ? "touch" : "unknown" };
}

function primarySelection(backend: ViroPanelInputBackend, source: Source): boolean {
  // OpenXR sends *every* button (including menu, grip and ABXY) to nodes
  // with onClick. Only the primary trigger/pinch is a panel selection.
  if (backend === "openxr") return source.input === "hand-or-controller";
  if (backend === "visionos") return source.input === "hand";
  return source.sourceId !== EYE_GAZE && source.sourceId !== null;
}

/** Bind real ViroNode hover, gaze and completed-click props; no generated code
 * and no direct changes to app-owned session state. getCurrent returns null
 * for an unmounted/disabled panel, so queued native events are ignored. */
export function createViroPanelInputBindings(getCurrent: () => PanelInputContext | null) {
  const emit = (type: SpatialPanelInputEvent["type"], position: unknown, source: unknown, gaze = false) => {
    const current = getCurrent();
    if (!current || !spatialIdSchema.safeParse(current.target.turnId).success || !spatialIdSchema.safeParse(current.target.panelId).success) return;
    const metadata = sourceFor(current.backend, source, gaze);
    if (type === "select" && !primarySelection(current.backend, metadata)) return;
    current.emit({
      type, target: { ...current.target }, ...metadata,
      ...(validVector(position) ? { position: [...position] as Vec3 } : {}),
    });
  };

  return {
    onHover(isHovering: boolean, position: Vec3, source: number) {
      // ViroBase calls onHover for all input, then additionally calls onGaze
      // for source 12. Let the dedicated gaze callback deliver that event once.
      if (source === EYE_GAZE) return;
      if (typeof isHovering === "boolean") emit(isHovering ? "focus" : "blur", position, source);
    },
    onGaze(isHovering: boolean, position: Vec3, source: number) {
      if (typeof isHovering === "boolean" && source === EYE_GAZE) emit(isHovering ? "focus" : "blur", position, source, true);
    },
    onClick(position: Vec3, source: number) {
      emit("select", position, source);
    },
  };
}

export interface ViroHandAnchors {
  /** Actual world/scene-space joints in metres, as emitted by the navigator. */
  wrist: Vec3;
  indexTip: Vec3;
  thumbTip: Vec3;
  /** Only if the bridge supplies a finite non-zero wrist quaternion. */
  wristOrientation?: [number, number, number, number];
}

function resolveHand(joints: ViroHandJoints | null | undefined): ViroHandAnchors | null {
  const wrist = joints?.wrist?.position, index = joints?.indexTip?.position, thumb = joints?.thumbTip?.position;
  if (!validVector(wrist) || !validVector(index) || !validVector(thumb)) return null;
  const orientation = joints?.wrist?.orientation;
  const validOrientation = Array.isArray(orientation) && orientation.length === 4 &&
    orientation.every(n => typeof n === "number" && Number.isFinite(n)) && Math.hypot(...orientation) > 0;
  return {
    wrist: [...wrist], indexTip: [...index], thumbTip: [...thumb],
    ...(validOrientation ? { wristOrientation: [...orientation] as [number, number, number, number] } : {}),
  };
}

/** Pass `event.nativeEvent` from a real navigator onHandUpdate callback.
 * Tracking loss / missing joints return null; never substitute an origin,
 * headset pose or inferred wrist orientation. Consumers transform these
 * world/scene-space joints into their own anchor parent's coordinates. */
export function resolveViroHandAnchors(event: ViroHandUpdateEvent): { left: ViroHandAnchors | null; right: ViroHandAnchors | null } {
  return { left: resolveHand(event?.left), right: resolveHand(event?.right) };
}

import type {
  PicoResolvedSurface,
  PicoSpatialRuntime,
  PicoWindowContainerBridge,
  PicoWindowContainerHost,
} from "@viro-external/pico-layout";
import type { SpatialSurfaceIntent } from "@viro-external/xr-contract";

type PicoProvider = {
  PicoWindowContainerHost: new (bridge: PicoWindowContainerBridge) => PicoWindowContainerHost;
  resolvePicoSurface(intent: SpatialSurfaceIntent, runtime: PicoSpatialRuntime): PicoResolvedSurface;
};

/**
 * Opt-in adapter for an Android app that already owns its PICO activity and
 * native dependencies. One session owns one activity-backed container.
 */
export function createPicoContentWindow(
  bridge: PicoWindowContainerBridge,
  provider: PicoProvider,
) {
  const host = new provider.PicoWindowContainerHost(bridge);

  return {
    open(intent: SpatialSurfaceIntent) {
      // Keep the current inline content mounted. The bridge receives an
      // activity class, not a React child or named pane.
      if (intent.role !== "content" || intent.fallback !== "inline") {
        return { kind: "fallback", reason: "CONTENT_WITH_INLINE_FALLBACK_REQUIRED" } as const;
      }
      const status = bridge.getLayoutBridgeStatus();
      if (status.sdkLinked !== true || status.spatialPlatform !== true) {
        return {
          kind: "fallback",
          reason: status.reason ?? "PICO_PLANAR_WINDOW_UNAVAILABLE",
        } as const;
      }
      const plan = provider.resolvePicoSurface(intent, {
        isSpatialAvailable: true,
        supportsWindowContainer: true,
      });
      if (plan.primitive !== "window-container-planar") {
        return { kind: "fallback", reason: "PICO_PLANAR_WINDOW_NOT_SELECTED" } as const;
      }
      return host.open(plan.id);
    },
    close: () => host.close(),
    dispose: () => host.dispose(),
  };
}

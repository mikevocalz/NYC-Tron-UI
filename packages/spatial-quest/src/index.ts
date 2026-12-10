// Web / default entry. There is no Horizon OS panel or OpenXR runtime in a
// browser (immersive web content belongs to the WebXR provider), so the
// provider reports not-this-platform and never imports native code. Native
// builds resolve index.native through the "react-native" export condition.
import type { SpatialProvider } from "@nyc-tron/core/spatial-provider";
import { notThisPlatformQuestProvider } from "./provider.ts";
import type { QuestSpatialProviderOptions } from "./provider.ts";
import type { OpenXrProbe } from "./native-contract.ts";
import type { ComponentType } from "react";

export { notThisPlatformQuestProvider, isQuestWindowSession, panelEventToSessionEvent, appEventToSessionEvent } from "./provider.ts";
export type { QuestImmersiveHost, QuestSpatialProviderOptions, QuestWindowSession } from "./provider.ts";
export { questCapabilities } from "./capabilities.ts";
export type { QuestFacts } from "./capabilities.ts";
export { questPermissionNames, questPermissions, permissionState, questPermissionStates } from "./permissions.ts";
export { xrResultName, XR_FB_PASSTHROUGH, XR_EXT_HAND_TRACKING } from "./openxr.ts";
export { NATIVE_MODULE_NAME, QUEST_PANEL_COMPONENT } from "./native-contract.ts";
export type { HorizonSignals, OpenXrProbe, PermissionFact, PanelEvent, AppStateEvent } from "./native-contract.ts";

/** Props the second panel's React root receives. */
export interface QuestPanelProps {
  readonly sessionId: string;
  readonly panelId: string;
  readonly role: string;
}

/** Web: always reports `not-this-platform`. */
export function createQuestSpatialProvider(_options: QuestSpatialProviderOptions = {}): SpatialProvider {
  return notThisPlatformQuestProvider({ web: true });
}

/** Web has no second panel, so nothing is registered; returns false. */
export function registerQuestPanelComponent(_component: ComponentType<QuestPanelProps>): boolean {
  return false;
}

/** Web has no OpenXR loader; resolves null. */
export async function probeQuestOpenXr(): Promise<(OpenXrProbe & { readonly resultName: string }) | null> {
  return null;
}

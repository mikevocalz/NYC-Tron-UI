// iOS / Android entry (the "react-native" export condition). Only Android
// links the NYCTronSpatialQuest module; iOS and Android phones report
// not-this-platform from the same code path.
import { requireOptionalNativeModule } from "expo";
import { AppRegistry, Platform } from "react-native";
import type { ComponentType } from "react";
import type { SpatialProvider } from "@nyc-tron/core/spatial-provider";
import { createQuestSpatialProvider as createProvider, notThisPlatformQuestProvider } from "./provider.ts";
import type { QuestSpatialProviderOptions } from "./provider.ts";
import { NATIVE_MODULE_NAME, QUEST_PANEL_COMPONENT, type OpenXrProbe, type QuestNative } from "./native-contract.ts";
import { xrResultName } from "./openxr.ts";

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

interface ExpoModulesV2Global {
  expoV2?: { modules?: Record<string, QuestNative | undefined> };
}

// Where the Expo Modules 2 object appears depends on the host: the packaged
// Expo 58.0.24 consumer (expo-modules-core 58) registers it on
// globalThis.expo.modules, read here through requireOptionalNativeModule;
// globalThis.expoV2.modules is checked first, as @nyc-tron/reserved-regions does.
function nativeModule(): QuestNative | null {
  if (Platform.OS !== "android") return null;
  return (globalThis as typeof globalThis & ExpoModulesV2Global).expoV2?.modules?.[NATIVE_MODULE_NAME]
    ?? requireOptionalNativeModule<QuestNative>(NATIVE_MODULE_NAME)
    ?? null;
}

/**
 * The Quest provider. Off Android it reports not-this-platform; on Android
 * without the linked module it reports runtime-missing.
 */
export function createQuestSpatialProvider(options: QuestSpatialProviderOptions = {}): SpatialProvider {
  if (Platform.OS !== "android") return notThisPlatformQuestProvider({ os: Platform.OS });
  return createProvider(nativeModule(), options);
}

/**
 * Registers the React root every second panel renders. Call it next to the
 * app's own AppRegistry.registerComponent. Returns false off Android.
 */
export function registerQuestPanelComponent(component: ComponentType<QuestPanelProps>): boolean {
  if (Platform.OS !== "android") return false;
  AppRegistry.registerComponent(QUEST_PANEL_COMPONENT, () => component);
  return true;
}

/**
 * Diagnostic: runs the OpenXR loader probe directly, on any Android device.
 * A phone or emulator without an OpenXR runtime answers
 * XR_ERROR_RUNTIME_UNAVAILABLE. Null when the module is not linked.
 */
export async function probeQuestOpenXr(): Promise<(OpenXrProbe & { readonly resultName: string }) | null> {
  const native = nativeModule();
  if (native === null) return null;
  const probe = await native.probeOpenXr();
  return { ...probe, resultName: xrResultName(probe.result) };
}

// Shapes the Android module (NYCTronSpatialQuest, Expo Modules 2) returns,
// and the interface the provider talks to. Pure types and constants: no
// react-native import, so node tests drive the provider with a fake.

/** The JS name the Kotlin @ExpoModule registers under. */
export const NATIVE_MODULE_NAME = "NYCTronSpatialQuest";

/** React root a second panel renders; QuestPanelActivity.COMPONENT_NAME. */
export const QUEST_PANEL_COMPONENT = "NYCTronQuestPanel";

/** Mirrors HorizonSignalsRecord.kt. */
export interface HorizonSignals {
  readonly horizonOs: boolean;
  readonly featureHorizonOs: boolean;
  readonly featureStandaloneVr: boolean;
  readonly featureHeadTracking: boolean;
  readonly metaVrSdkVersion: number | null;
  readonly horizonOsDisplayName: string | null;
  readonly panelActivityDeclared: boolean;
  readonly androidSdkInt: number;
}

/** Mirrors OpenXrProbeRecord.kt. */
export interface OpenXrProbe {
  readonly loaderLoaded: boolean;
  /** XrResult; 0 is XR_SUCCESS. */
  readonly result: number;
  readonly extensions: readonly string[];
}

/** Mirrors PermissionFactRecord.kt. */
export interface PermissionFact {
  readonly name: string;
  readonly declared: boolean;
  readonly granted: boolean;
  readonly requestedBefore: boolean;
  readonly showRationale: boolean;
}

/** Mirrors PanelEventRecord.kt. */
export interface PanelEvent {
  readonly sessionId: string;
  readonly type: "created" | "resumed" | "paused" | "focus" | "blur" | "closed" | "destroyed";
  readonly reason?: string | null;
}

/** Mirrors AppStateRecord.kt. */
export interface AppStateEvent {
  readonly type: "foreground" | "background";
}

export interface NativeSubscription { remove(): void }

/** The native module as the provider uses it. */
export interface QuestNative {
  readSignals(): HorizonSignals;
  probeOpenXr(): Promise<OpenXrProbe>;
  permissionFacts(names: readonly string[]): PermissionFact[];
  requestPermissions(names: readonly string[]): Promise<PermissionFact[]>;
  openPanel(request: { sessionId: string; panelId: string; role: string }): Promise<boolean>;
  closePanel(sessionId: string): Promise<boolean>;
  addListener(event: "panel", listener: (event: PanelEvent) => void): NativeSubscription;
  addListener(event: "app", listener: (event: AppStateEvent) => void): NativeSubscription;
}

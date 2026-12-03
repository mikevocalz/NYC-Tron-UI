// Shapes the NYCTronSpatialPico Expo module (android/) returns. Kept apart
// from the provider so tests and the web entry can use them without loading
// any native code.

/** android/.../OpenXrProbeRecord.kt. Result fields hold XrResult names. */
export interface PicoOpenXrProbe {
  readonly loaderInit: string;
  readonly enumerate: string;
  /** Instance extension names the runtime lists, e.g. "XR_KHR_android_create_instance". */
  readonly extensions: readonly string[];
  readonly createInstance: string;
  readonly runtimeName: string;
  readonly runtimeVersion: string;
  readonly getSystem: string;
  readonly systemName: string;
  readonly vendorId: number;
  readonly blendModes: readonly string[];
}

export type PicoSdkStatus = "not-linked" | "check-failed" | "not-spatial-platform" | "spatial-platform";

/** android/.../DetectionRecord.kt. */
export interface PicoNativeDetection {
  readonly sdkStatus: PicoSdkStatus;
  readonly sdkError: string;
  readonly sdkVersion: string;
  /** "shared" | "full" | "unknown", or "" when the SDK was not asked. */
  readonly spaceState: string;
  /** "window" | "stage" | "none", or "" when the SDK was not asked. */
  readonly containerType: string;
  /** Set when the SDK's container lookup threw; containerType is then "none". */
  readonly containerError: string;
  readonly containerName: string;
  readonly hasActivity: boolean;
  readonly openXr: PicoOpenXrProbe;
}

export type PicoNativePermissionStateName = "granted" | "denied" | "prompt" | "undeclared";

/** android/.../PermissionStateRecord.kt. */
export interface PicoNativePermissionState {
  readonly permission: string;
  readonly state: PicoNativePermissionStateName;
}

/** android/.../WindowRecord.kt. `accepted` is the SDK's return value, not an observed resize. */
export interface PicoNativeWindowResult {
  readonly accepted: boolean;
  readonly error: string;
  readonly containerName: string;
  readonly requestedWidthPx: number;
  readonly requestedHeightPx: number;
  readonly currentWidthPx: number;
  readonly currentHeightPx: number;
}

/** android/.../SessionEventRecord.kt. */
export interface PicoNativeSessionEvent {
  readonly type: "paused" | "resumed" | "lost" | "resized";
  readonly reason: string;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly widthMeters: number;
  readonly heightMeters: number;
}

export interface PicoNativeSubscription {
  remove(): void;
}

/** The module as JS sees it on globalThis.expoV2.modules.NYCTronSpatialPico. */
export interface PicoNativeModule {
  detect(): Promise<PicoNativeDetection>;
  permissionStates(permissions: readonly string[]): Promise<readonly PicoNativePermissionState[]>;
  requestPermissions(permissions: readonly string[]): Promise<readonly PicoNativePermissionState[]>;
  openWindow(widthMeters: number, heightMeters: number): Promise<PicoNativeWindowResult>;
  resizeWindow(widthMeters: number, heightMeters: number): Promise<PicoNativeWindowResult>;
  closeWindow(): Promise<PicoNativeWindowResult>;
  addListener(eventName: "session", listener: (event: PicoNativeSessionEvent) => void): PicoNativeSubscription;
}

export const NATIVE_MODULE_NAME = "NYCTronSpatialPico";

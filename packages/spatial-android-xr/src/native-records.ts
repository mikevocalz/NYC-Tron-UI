// Shapes the NYCTronSpatialAndroidXR Expo module sends to JS. Field names
// match the Kotlin @Record classes in android/src/main/java/com/nyctron/
// spatialandroidxr; the package tests compare the two.

export const NATIVE_MODULE_NAME = "NYCTronSpatialAndroidXR";

/** Jetpack XR artifacts the native module compiles against. */
export const JETPACK_XR_VERSIONS = Object.freeze({
  "androidx.xr.runtime:runtime": "1.0.0",
  "androidx.xr.scenecore:scenecore": "1.0.0",
});

export type NativeSessionCreation =
  | "ready" | "apk-required" | "unsupported-device" | "timed-out" | "failed" | "skipped" | "no-activity";

export interface NativeDetection {
  readonly sdkInt: number;
  readonly featureSpatialApi: boolean;
  readonly featureOpenXr: boolean;
  readonly session: NativeSessionCreation;
  readonly sessionDetail?: string | null;
  /** SceneCore SpatialCapability wire names, e.g. "spatial-3d-content". */
  readonly capabilities: readonly string[];
  readonly fullSpace: boolean;
  readonly passthroughOpacity?: number | null;
  readonly activeMode?: string | null;
}

export interface NativePermissionState {
  readonly permission: string;
  readonly state: string;
}

export interface NativeStartResult {
  readonly fallback?: string | null;
  readonly message?: string | null;
}

export interface NativeSessionEvent {
  readonly type: string;
  readonly reason?: string | null;
}

export interface NativeSubscription { remove(): void }

/** The module's JS surface. Every method is async on the native side. */
export interface AndroidXrNative {
  detect(): Promise<NativeDetection>;
  permissionStates(permissions: readonly string[]): Promise<readonly NativePermissionState[]>;
  requestPermissions(permissions: readonly string[]): Promise<readonly NativePermissionState[]>;
  startSession(mode: string, widthMeters: number | null, heightMeters: number | null): Promise<NativeStartResult>;
  endSession(): Promise<void>;
  addListener(eventName: "session", listener: (event: NativeSessionEvent) => void): NativeSubscription;
}

// Expo config plugin for @nyc-tron/spatial-quest (loaded by app.plugin.cjs).
//
// It adds only what this provider needs on top of expo-horizon-core, which
// stays the owner of the Horizon build: the quest/mobile product flavors,
// com.oculus.supportedDevices, the main activity's panel size, the Horizon
// App ID and the prohibited-permission removals. Do not repeat those here.
//
// Added here, from Meta's docs:
// - <uses-feature android.hardware.vr.headtracking required="false" version="1">:
//   a panel app does not require 6DoF ("Application Manifests for Release
//   Builds"). Configure expo-horizon-core with disableVrHeadtracking: true,
//   or its quest manifest declares required="true" and the merge keeps true.
// - Hand tracking: com.oculus.permission.HAND_TRACKING and the
//   oculus.software.handtracking feature ("Enable Hand Tracking"), the feature
//   required="false" so phones and controller-only use still install.
// - Opt-in permissions: USE_SCENE, USE_ANCHOR_API, EYE_TRACKING, HEADSET_CAMERA.
// - Optional: the second panel's default size (QuestPanelActivity <layout>).
// - packaging pickFirst for lib/*/libopenxr_loader.so: Viro's prebuilt
//   renderer AAR packs the same Khronos 1.1.65 loader bytes as the Maven AAR
//   this module depends on, and two copies fail mergeNativeLibs.
//
// Not added: com.oculus.intent.category.VR. Only the immersive activity may
// carry it (Viro's plugin puts it on Viro's VRActivity); on any other
// activity Horizon OS stops treating the app as a panel.
import { withAndroidManifest, withAppBuildGradle } from "expo/config-plugins";
import type { AndroidConfig, ConfigPlugin, ExportedConfigWithProps } from "expo/config-plugins";

type AndroidManifest = AndroidConfig.Manifest.AndroidManifest;

export interface QuestPanelWindowOptions {
  /** e.g. "1024dp". Horizon OS opens the second panel at this size. */
  readonly defaultWidth: string;
  readonly defaultHeight: string;
  /** Optional floor; Horizon OS ignores values below 320dp x 500dp. */
  readonly minWidth?: string;
  readonly minHeight?: string;
}

export interface SpatialQuestPluginOptions {
  /** HAND_TRACKING permission and the hand-tracking feature. Default true. */
  readonly handTracking?: boolean;
  /** com.oculus.permission.USE_SCENE (runtime permission). Default false. */
  readonly scene?: boolean;
  /** com.oculus.permission.USE_ANCHOR_API. Default false. */
  readonly anchors?: boolean;
  /**
   * com.oculus.permission.EYE_TRACKING. Default false. Look and Pinch review
   * fails a 2D app that requests it; request it only for the immersive route.
   */
  readonly eyeTracking?: boolean;
  /** horizonos.permission.HEADSET_CAMERA (passthrough camera access). Default false. */
  readonly headsetCamera?: boolean;
  /** Default size of the second panel. Omit to keep 1024dp x 640dp. */
  readonly panelWindow?: QuestPanelWindowOptions;
  /** Add the libopenxr_loader.so pickFirst. Default true. */
  readonly openXrLoaderPickFirst?: boolean;
}

const PANEL_ACTIVITY = "com.nyctron.spatialquest.QuestPanelActivity";
// Same list as android/src/main/AndroidManifest.xml; a test keeps them equal.
export const PANEL_CONFIG_CHANGES = "density|fontScale|keyboard|keyboardHidden|layoutDirection|locale|mcc|mnc|navigation|orientation|screenLayout|screenSize|smallestScreenSize|uiMode|colorMode";
const GRADLE_MARKER = "// @nyc-tron/spatial-quest: one libopenxr_loader.so";
const DP = /^\d+(?:\.\d+)?dp$/;

type ManifestItem = { $: Record<string, string> };

function validateOptions(options: SpatialQuestPluginOptions): void {
  const panel = options.panelWindow;
  if (panel === undefined) return;
  for (const key of ["defaultWidth", "defaultHeight", "minWidth", "minHeight"] as const) {
    const value = panel[key];
    if (value === undefined && (key === "minWidth" || key === "minHeight")) continue;
    if (typeof value !== "string" || !DP.test(value) || parseFloat(value) <= 0) {
      throw new Error(`[@nyc-tron/spatial-quest] panelWindow.${key} must be a positive dp size such as "1024dp".`);
    }
  }
}

function addNamed(list: ManifestItem[], name: string, extra: Record<string, string> = {}): void {
  const existing = list.find(item => item.$["android:name"] === name);
  if (existing) {
    Object.assign(existing.$, extra);
    return;
  }
  list.push({ $: { "android:name": name, ...extra } });
}

/** The Android permissions the options ask for. */
export function questManifestPermissions(options: SpatialQuestPluginOptions): string[] {
  const permissions: string[] = [];
  if (options.handTracking !== false) permissions.push("com.oculus.permission.HAND_TRACKING");
  if (options.scene === true) permissions.push("com.oculus.permission.USE_SCENE");
  if (options.anchors === true) permissions.push("com.oculus.permission.USE_ANCHOR_API");
  if (options.eyeTracking === true) permissions.push("com.oculus.permission.EYE_TRACKING");
  if (options.headsetCamera === true) permissions.push("horizonos.permission.HEADSET_CAMERA");
  return permissions;
}

/** Mutates and returns the parsed AndroidManifest. Idempotent. */
export function applyQuestManifest(manifest: AndroidManifest, options: SpatialQuestPluginOptions = {}): AndroidManifest {
  validateOptions(options);
  const root = manifest.manifest as AndroidManifest["manifest"] & {
    "uses-feature"?: ManifestItem[];
    "uses-permission"?: ManifestItem[];
  };
  root.$["xmlns:tools"] ??= "http://schemas.android.com/tools";
  const permissions = (root["uses-permission"] ??= []);
  for (const permission of questManifestPermissions(options)) addNamed(permissions, permission);

  const features = (root["uses-feature"] ??= []);
  addNamed(features, "android.hardware.vr.headtracking", { "android:required": "false", "android:version": "1" });
  if (options.handTracking !== false) addNamed(features, "oculus.software.handtracking", { "android:required": "false" });

  const panel = options.panelWindow;
  if (panel !== undefined) {
    const application = root.application?.[0];
    if (!application) throw new Error("[@nyc-tron/spatial-quest] AndroidManifest has no <application>.");
    const activities = ((application as { activity?: unknown[] }).activity ??= []) as Array<ManifestItem & { layout?: ManifestItem[] }>;
    const layout: Record<string, string> = {
      "android:defaultWidth": panel.defaultWidth,
      "android:defaultHeight": panel.defaultHeight,
    };
    if (panel.minWidth) layout["android:minWidth"] = panel.minWidth;
    if (panel.minHeight) layout["android:minHeight"] = panel.minHeight;
    const declaration = {
      $: {
        "android:name": PANEL_ACTIVITY,
        "android:exported": "false",
        "android:resizeableActivity": "true",
        "android:theme": "@style/Theme.AppCompat.DayNight.NoActionBar",
        "android:configChanges": PANEL_CONFIG_CHANGES,
        // Replaces the library's declaration, including its <layout>.
        "tools:node": "replace",
      },
      layout: [{ $: layout }],
    };
    const index = activities.findIndex(a => a.$?.["android:name"] === PANEL_ACTIVITY);
    if (index >= 0) activities[index] = declaration;
    else activities.push(declaration);
  }
  return manifest;
}

/** Appends the loader pickFirst to app/build.gradle once. */
export function applyQuestAppBuildGradle(contents: string): string {
  if (contents.includes(GRADLE_MARKER)) return contents;
  return `${contents.trimEnd()}

${GRADLE_MARKER} (Viro's renderer AAR and the Khronos AAR carry identical copies)
android {
    packagingOptions {
        jniLibs {
            pickFirsts.add("**/libopenxr_loader.so")
        }
    }
}
`;
}

/** True when the app config lists expo-horizon-core without disableVrHeadtracking: true. */
export function horizonCoreKeepsHeadtrackingRequired(pluginList: unknown): boolean {
  if (!Array.isArray(pluginList)) return false;
  for (const entry of pluginList) {
    const [name, options] = Array.isArray(entry) ? entry : [entry, undefined];
    if (name !== "expo-horizon-core") continue;
    return !(options && typeof options === "object" && (options as { disableVrHeadtracking?: unknown }).disableVrHeadtracking === true);
  }
  return false;
}

const withSpatialQuest: ConfigPlugin<SpatialQuestPluginOptions | void> = (config, rawOptions) => {
  const options: SpatialQuestPluginOptions = rawOptions ?? {};
  validateOptions(options);
  if (horizonCoreKeepsHeadtrackingRequired(config.plugins)) {
    console.warn("[@nyc-tron/spatial-quest] expo-horizon-core will mark android.hardware.vr.headtracking required. A panel app should set disableVrHeadtracking: true in its options.");
  }
  let next = withAndroidManifest(config, (mod: ExportedConfigWithProps<AndroidManifest>) => {
    mod.modResults = applyQuestManifest(mod.modResults, options);
    return mod;
  });
  if (options.openXrLoaderPickFirst !== false) {
    next = withAppBuildGradle(next, mod => {
      if (mod.modResults.language !== "groovy") {
        throw new Error("[@nyc-tron/spatial-quest] app/build.gradle.kts is not supported; add the libopenxr_loader.so pickFirst by hand.");
      }
      mod.modResults.contents = applyQuestAppBuildGradle(mod.modResults.contents);
      return mod;
    });
  }
  return next;
};

export default withSpatialQuest;

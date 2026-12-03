// Expo config plugin for @nyc-tron/spatial-pico. Applied by prebuild through
// the package's app.plugin.js:
//
//   "plugins": [["@nyc-tron/spatial-pico", { "handTracking": true, "spatialData": true }]]
//
// It adds the PICO Spatial SDK runtime to the app and the Gradle rules that
// keep one Compose graph (see gradle.ts), and declares the PICO runtime
// permissions the app opts into.
// expo/config-plugins is CommonJS (module.exports = require("@expo/config-plugins")).
// A namespace import reads the re-exported names through Node's CommonJS
// export detection.
import * as configPlugins from "expo/config-plugins";
import type { ConfigPlugin } from "expo/config-plugins";
import { APP_MARKER, ROOT_MARKER, appendOnce, picoAppGradleBlock, picoRootGradleBlock } from "./gradle.ts";
import { PICO_EYE_TRACKING_PERMISSION, PICO_HAND_TRACKING_PERMISSION, PICO_SPATIAL_DATA_PERMISSION } from "../mapping.ts";

export interface SpatialPicoPluginOptions {
  /** Add the PICO Spatial SDK 6.2.8 runtime and the Compose alignment. Default true. */
  readonly spatialSdk?: boolean;
  /** Declare com.picovr.permission.HAND_TRACKING. */
  readonly handTracking?: boolean;
  /** Declare com.picovr.permission.SPATIAL_DATA (anchors, planes, meshes). */
  readonly spatialData?: boolean;
  /** Declare com.picovr.permission.EYE_TRACKING. */
  readonly eyeTracking?: boolean;
}

export function picoManifestPermissions(options: SpatialPicoPluginOptions): string[] {
  const permissions: string[] = [];
  if (options.handTracking === true) permissions.push(PICO_HAND_TRACKING_PERMISSION);
  if (options.spatialData === true) permissions.push(PICO_SPATIAL_DATA_PERMISSION);
  if (options.eyeTracking === true) permissions.push(PICO_EYE_TRACKING_PERMISSION);
  return permissions;
}

const { AndroidConfig, withAndroidManifest, withAppBuildGradle, withProjectBuildGradle } = configPlugins;

const withSpatialPico: ConfigPlugin<SpatialPicoPluginOptions | void> = (config, rawOptions) => {
  const options: SpatialPicoPluginOptions = rawOptions ?? {};
  let next = config;
  if (options.spatialSdk !== false) {
    next = withProjectBuildGradle(next, mod => {
      if (mod.modResults.language !== "groovy") {
        throw new Error("@nyc-tron/spatial-pico: android/build.gradle must be Groovy to add the PICO Compose rules");
      }
      mod.modResults.contents = appendOnce(mod.modResults.contents, picoRootGradleBlock(), ROOT_MARKER);
      return mod;
    });
    next = withAppBuildGradle(next, mod => {
      if (mod.modResults.language !== "groovy") {
        throw new Error("@nyc-tron/spatial-pico: android/app/build.gradle must be Groovy to add the PICO Spatial SDK");
      }
      mod.modResults.contents = appendOnce(mod.modResults.contents, picoAppGradleBlock(), APP_MARKER);
      return mod;
    });
  }
  const permissions = picoManifestPermissions(options);
  if (permissions.length > 0) {
    next = withAndroidManifest(next, mod => {
      AndroidConfig.Permissions.ensurePermissions(mod.modResults, permissions);
      return mod;
    });
  }
  return next;
};

export default withSpatialPico;

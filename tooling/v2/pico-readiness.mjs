// Evidence classification for PICO OS 6 features. Input is what the packaged
// app recorded: the pico-os6 provider's detect() result, whether the package
// binds the feature, the permission state and the observation from a run.
// It never queries a device and never turns a request into a pass.
export const picoSpatialFeatures = Object.freeze([
  "window-container", "window-resize", "subwindow", "augment", "toolbar",
  "spatial-popup", "volume", "stage", "attachment-panel", "space-transition",
  "hand-tracking", "spatial-anchor", "scene-mesh"
]);
// Features @nyc-tron/spatial-pico binds today.
export const picoBoundFeatures = Object.freeze(["window-container", "window-resize"]);
const permissionRequired = new Set(["hand-tracking", "spatial-anchor", "scene-mesh"]);

export function assessPicoSpatialFeature({ feature, capabilities, permission, observation }) {
  if (!picoSpatialFeatures.includes(feature)) throw new RangeError("Unknown PICO spatial feature");
  if (capabilities?.platform !== "pico-os6" || capabilities.available !== true) return "unavailable";
  if (!picoBoundFeatures.includes(feature)) return "unbound";
  if (permissionRequired.has(feature) && permission !== "granted") return "permission-required";
  if (observation === "physical-passed") return "physical-passed";
  if (observation === "emulator-passed") return "emulator-passed";
  if (observation === "failed") return "failed";
  return "unverified";
}

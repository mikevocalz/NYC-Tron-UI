// Evidence classification only. Do not use it as an SDK probe or a second
// PICO layout resolver. The host provides the actual expo-pico status and
// separate observations from the running native surface.
export const picoSpatialFeatures = Object.freeze([
  "window-container", "window-resize", "subwindow", "augment", "toolbar",
  "spatial-popup", "volume", "stage", "attachment-panel", "space-transition",
  "hand-tracking", "spatial-anchor", "scene-mesh"
]);
const permissionRequired = new Set(["hand-tracking", "spatial-anchor", "scene-mesh"]);

export function assessPicoSpatialFeature({ feature, bridgeStatus, bindingPresent, permission, observation }) {
  if (!picoSpatialFeatures.includes(feature)) throw new RangeError("Unknown PICO spatial feature");
  if (bridgeStatus?.sdkLinked !== true || bridgeStatus?.spatialPlatform !== true) {
    return "unavailable";
  }
  // The existing nativeLayoutBridgeBound flag covers WindowContainer only.
  // Require evidence that the specific operation is wired.
  if (bindingPresent !== true) return "unbound";
  if (permissionRequired.has(feature) && permission !== "granted") return "permission-required";
  if (observation === "physical-passed") return "physical-passed";
  if (observation === "emulator-passed") return "emulator-passed";
  if (observation === "failed") return "failed";
  return "unverified";
}

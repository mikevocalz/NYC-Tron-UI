// Pure policy fixture for the Android XR native adapter, not a runtime probe.
// The adapter must populate extension names from the active OpenXR runtime
// and mode flags from XrSystemSpatialContainerPropertiesEXT.
export function resolveContainerAvailability({ extensions, supportsBounded, supportsImmersive }) {
  if (!Array.isArray(extensions) || extensions.some(name => typeof name !== "string")) {
    throw new TypeError("Expected enumerated OpenXR extension names");
  }
  const names = new Set(extensions);
  if (!names.has("XR_EXT_spatial_container") || !names.has("XR_EXT_spatial_container_self_rendering")) {
    return { bounded: false, immersive: false, reason: "missing-extension" };
  }
  if (typeof supportsBounded !== "boolean" || typeof supportsImmersive !== "boolean") {
    return { bounded: false, immersive: false, reason: "unknown-system-properties" };
  }
  return { bounded: supportsBounded, immersive: supportsImmersive, reason: supportsBounded || supportsImmersive ? "supported-mode" : "no-supported-mode" };
}

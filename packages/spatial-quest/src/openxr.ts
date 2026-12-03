// OpenXR facts the provider reads from the probe. Names are the registry
// strings from the Khronos 1.1.65 headers (openxr.h).

export const XR_SUCCESS = 0;

/** Passthrough on Meta Quest; required for immersive-ar. */
export const XR_FB_PASSTHROUGH = "XR_FB_passthrough";
/** Articulated hand joints. */
export const XR_EXT_HAND_TRACKING = "XR_EXT_hand_tracking";

const resultNames: Readonly<Record<number, string>> = Object.freeze({
  0: "XR_SUCCESS",
  [-1]: "XR_ERROR_VALIDATION_FAILURE",
  [-2]: "XR_ERROR_RUNTIME_FAILURE",
  [-3]: "XR_ERROR_OUT_OF_MEMORY",
  [-7]: "XR_ERROR_FUNCTION_UNSUPPORTED",
  [-9]: "XR_ERROR_EXTENSION_NOT_PRESENT",
  [-11]: "XR_ERROR_SIZE_INSUFFICIENT",
  [-51]: "XR_ERROR_RUNTIME_UNAVAILABLE",
});

/** Registry name for an XrResult, or `XrResult(<code>)` for codes not listed. */
export function xrResultName(result: number): string {
  return resultNames[result] ?? `XrResult(${result})`;
}

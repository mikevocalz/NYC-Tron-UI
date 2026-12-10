// Reads what the installed OpenXR runtime reports, through the Khronos
// loader for Android. No session is created and nothing is rendered: the
// app's Viro route owns immersive rendering.
#pragma once

#include <jni.h>

#include <cstdint>
#include <string>
#include <vector>

namespace nyctron::spatialpico {

struct OpenXrExtension {
  std::string name;
  uint32_t version;
};

// One probe run. Every field is what the loader or runtime returned; a step
// that was not reached keeps its default and its result string stays empty.
struct OpenXrProbeResult {
  // xrInitializeLoaderKHR.
  std::string loaderInitResult;
  // xrEnumerateInstanceExtensionProperties with no layer.
  std::string enumerateResult;
  std::vector<OpenXrExtension> extensions;
  // xrCreateInstance, xrGetInstanceProperties.
  std::string createInstanceResult;
  std::string runtimeName;
  std::string runtimeVersion;
  // xrGetSystem for XR_FORM_FACTOR_HEAD_MOUNTED_DISPLAY.
  std::string getSystemResult;
  std::string systemName;
  uint32_t vendorId = 0;
  // xrEnumerateEnvironmentBlendModes for the primary stereo view.
  std::vector<std::string> blendModes;
};

// `vm` and `context` come from JNI_OnLoad and the caller; `context` should be
// the current Activity when there is one (XR_KHR_android_create_instance
// accepts an Activity or an application Context).
OpenXrProbeResult probeOpenXr(JavaVM* vm, jobject applicationContext, jobject activityOrContext);

}  // namespace nyctron::spatialpico

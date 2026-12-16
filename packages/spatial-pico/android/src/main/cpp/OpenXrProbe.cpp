#include "OpenXrProbe.hpp"

#define XR_USE_PLATFORM_ANDROID
#include <openxr/openxr.h>
#include <openxr/openxr_platform.h>
#include <openxr/openxr_reflection.h>

#include <cstring>
#include <mutex>

namespace nyctron::spatialpico {
namespace {

// Zero-initializes an OpenXR struct and sets its type tag. Brace-init with
// only the type trips -Wmissing-field-initializers.
template <typename T>
T xrStruct(XrStructureType type) {
  T value{};
  value.type = type;
  return value;
}

std::string resultName(XrResult result) {
  switch (result) {
#define NYCTRON_XR_RESULT_CASE(name, value) \
  case name:                                \
    return #name;
    XR_LIST_ENUM_XrResult(NYCTRON_XR_RESULT_CASE)
#undef NYCTRON_XR_RESULT_CASE
    default:
      return "XR_RESULT_" + std::to_string(static_cast<int32_t>(result));
  }
}

std::string blendModeName(XrEnvironmentBlendMode mode) {
  switch (mode) {
#define NYCTRON_XR_BLEND_CASE(name, value) \
  case name:                               \
    return #name;
    XR_LIST_ENUM_XrEnvironmentBlendMode(NYCTRON_XR_BLEND_CASE)
#undef NYCTRON_XR_BLEND_CASE
    default:
      return "XR_ENVIRONMENT_BLEND_MODE_" + std::to_string(static_cast<int32_t>(mode));
  }
}

std::string versionString(XrVersion version) {
  return std::to_string(XR_VERSION_MAJOR(version)) + "." + std::to_string(XR_VERSION_MINOR(version)) + "." +
         std::to_string(XR_VERSION_PATCH(version));
}

// The loader keeps the init info for the life of the process, so the
// application context is held as a global reference and initialized once.
std::once_flag loaderOnce;
XrResult loaderInitResult = XR_ERROR_INITIALIZATION_FAILED;

XrResult initializeLoader(JavaVM* vm, JNIEnv* env, jobject applicationContext) {
  std::call_once(loaderOnce, [&] {
    PFN_xrInitializeLoaderKHR initializeLoaderFn = nullptr;
    XrResult lookup = xrGetInstanceProcAddr(
        XR_NULL_HANDLE, "xrInitializeLoaderKHR", reinterpret_cast<PFN_xrVoidFunction*>(&initializeLoaderFn));
    if (XR_FAILED(lookup) || initializeLoaderFn == nullptr) {
      loaderInitResult = XR_FAILED(lookup) ? lookup : XR_ERROR_FUNCTION_UNSUPPORTED;
      return;
    }
    auto info = xrStruct<XrLoaderInitInfoAndroidKHR>(XR_TYPE_LOADER_INIT_INFO_ANDROID_KHR);
    info.applicationVM = vm;
    info.applicationContext = env->NewGlobalRef(applicationContext);
    loaderInitResult = initializeLoaderFn(reinterpret_cast<const XrLoaderInitInfoBaseHeaderKHR*>(&info));
  });
  return loaderInitResult;
}

bool hasExtension(const std::vector<OpenXrExtension>& extensions, const char* name) {
  for (const auto& extension : extensions) {
    if (extension.name == name) return true;
  }
  return false;
}

void readSystem(XrInstance instance, OpenXrProbeResult& out) {
  auto systemInfo = xrStruct<XrSystemGetInfo>(XR_TYPE_SYSTEM_GET_INFO);
  systemInfo.formFactor = XR_FORM_FACTOR_HEAD_MOUNTED_DISPLAY;
  XrSystemId systemId = XR_NULL_SYSTEM_ID;
  XrResult getSystem = xrGetSystem(instance, &systemInfo, &systemId);
  out.getSystemResult = resultName(getSystem);
  if (XR_FAILED(getSystem)) return;

  auto systemProperties = xrStruct<XrSystemProperties>(XR_TYPE_SYSTEM_PROPERTIES);
  if (XR_SUCCEEDED(xrGetSystemProperties(instance, systemId, &systemProperties))) {
    out.systemName = systemProperties.systemName;
    out.vendorId = systemProperties.vendorId;
  }

  uint32_t blendCount = 0;
  const auto viewType = XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO;
  if (XR_FAILED(xrEnumerateEnvironmentBlendModes(instance, systemId, viewType, 0, &blendCount, nullptr))) return;
  std::vector<XrEnvironmentBlendMode> modes(blendCount);
  if (XR_FAILED(xrEnumerateEnvironmentBlendModes(instance, systemId, viewType, blendCount, &blendCount, modes.data()))) {
    return;
  }
  modes.resize(blendCount);
  for (auto mode : modes) out.blendModes.push_back(blendModeName(mode));
}

}  // namespace

OpenXrProbeResult probeOpenXr(JavaVM* vm, jobject applicationContext, jobject activityOrContext) {
  OpenXrProbeResult out;
  JNIEnv* env = nullptr;
  if (vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) != JNI_OK || env == nullptr) {
    out.loaderInitResult = "JNI_ENV_UNAVAILABLE";
    return out;
  }

  XrResult init = initializeLoader(vm, env, applicationContext);
  out.loaderInitResult = resultName(init);
  if (XR_FAILED(init)) return out;

  uint32_t count = 0;
  XrResult enumerate = xrEnumerateInstanceExtensionProperties(nullptr, 0, &count, nullptr);
  if (XR_SUCCEEDED(enumerate)) {
    std::vector<XrExtensionProperties> properties(count, xrStruct<XrExtensionProperties>(XR_TYPE_EXTENSION_PROPERTIES));
    enumerate = xrEnumerateInstanceExtensionProperties(nullptr, count, &count, properties.data());
    if (XR_SUCCEEDED(enumerate)) {
      properties.resize(count);
      for (const auto& property : properties) {
        out.extensions.push_back({property.extensionName, property.extensionVersion});
      }
    }
  }
  out.enumerateResult = resultName(enumerate);
  if (XR_FAILED(enumerate)) return out;

  if (!hasExtension(out.extensions, XR_KHR_ANDROID_CREATE_INSTANCE_EXTENSION_NAME)) {
    out.createInstanceResult = "XR_KHR_android_create_instance missing";
    return out;
  }

  auto androidInfo = xrStruct<XrInstanceCreateInfoAndroidKHR>(XR_TYPE_INSTANCE_CREATE_INFO_ANDROID_KHR);
  androidInfo.applicationVM = vm;
  androidInfo.applicationActivity = activityOrContext;

  const char* enabled[] = {XR_KHR_ANDROID_CREATE_INSTANCE_EXTENSION_NAME};
  auto createInfo = xrStruct<XrInstanceCreateInfo>(XR_TYPE_INSTANCE_CREATE_INFO);
  createInfo.next = &androidInfo;
  std::strncpy(createInfo.applicationInfo.applicationName, "NYCTronSpatialPicoProbe", XR_MAX_APPLICATION_NAME_SIZE - 1);
  std::strncpy(createInfo.applicationInfo.engineName, "NYCTron", XR_MAX_ENGINE_NAME_SIZE - 1);
  createInfo.applicationInfo.apiVersion = XR_API_VERSION_1_0;
  createInfo.enabledExtensionCount = 1;
  createInfo.enabledExtensionNames = enabled;

  XrInstance instance = XR_NULL_HANDLE;
  XrResult create = xrCreateInstance(&createInfo, &instance);
  out.createInstanceResult = resultName(create);
  if (XR_FAILED(create)) return out;

  auto instanceProperties = xrStruct<XrInstanceProperties>(XR_TYPE_INSTANCE_PROPERTIES);
  if (XR_SUCCEEDED(xrGetInstanceProperties(instance, &instanceProperties))) {
    out.runtimeName = instanceProperties.runtimeName;
    out.runtimeVersion = versionString(instanceProperties.runtimeVersion);
  }
  readSystem(instance, out);
  xrDestroyInstance(instance);
  return out;
}

}  // namespace nyctron::spatialpico

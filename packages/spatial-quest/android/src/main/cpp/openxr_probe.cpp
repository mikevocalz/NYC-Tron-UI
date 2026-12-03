// Asks the OpenXR loader which instance extensions the installed runtime
// offers. It creates no XrInstance and no session, so it never takes the
// display from the 2D panel; immersive rendering stays with Viro.
//
// Android needs xrInitializeLoaderKHR (XR_KHR_loader_init_android) before any
// other loader call. Viro's renderer links the same libopenxr_loader.so
// (Khronos 1.1.65) and initializes it again with its own activity, which the
// loader accepts.
#include <jni.h>

#include <cstdint>
#include <vector>

#include <openxr/openxr.h>
#include <openxr/openxr_platform.h>

namespace {

JavaVM* gVm = nullptr;

// Adds one Java string to a java.util.List. Returns false if JNI threw.
bool addString(JNIEnv* env, jobject list, jmethodID add, const char* value) {
  jstring text = env->NewStringUTF(value);
  if (text == nullptr) {
    env->ExceptionClear();
    return false;
  }
  env->CallBooleanMethod(list, add, text);
  env->DeleteLocalRef(text);
  if (!env->ExceptionCheck()) return true;
  env->ExceptionClear();
  return false;
}

XrResult initializeLoader(jobject context) {
  PFN_xrInitializeLoaderKHR initialize = nullptr;
  XrResult result = xrGetInstanceProcAddr(
      XR_NULL_HANDLE, "xrInitializeLoaderKHR",
      reinterpret_cast<PFN_xrVoidFunction*>(&initialize));
  if (XR_FAILED(result) || initialize == nullptr) {
    return XR_FAILED(result) ? result : XR_ERROR_FUNCTION_UNSUPPORTED;
  }
  XrLoaderInitInfoAndroidKHR info{};
  info.type = XR_TYPE_LOADER_INIT_INFO_ANDROID_KHR;
  info.next = nullptr;
  info.applicationVM = gVm;
  info.applicationContext = context;
  return initialize(reinterpret_cast<const XrLoaderInitInfoBaseHeaderKHR*>(&info));
}

}  // namespace

extern "C" JNIEXPORT jint JNI_OnLoad(JavaVM* vm, void*) {
  gVm = vm;
  return JNI_VERSION_1_6;
}

// Fills `out` (java.util.List<String>) with the runtime's instance extension
// names and returns the XrResult. A device without an OpenXR runtime returns
// XR_ERROR_RUNTIME_UNAVAILABLE from the loader.
extern "C" JNIEXPORT jint JNICALL
Java_com_nyctron_spatialquest_OpenXrProbe_nativeEnumerateExtensions(
    JNIEnv* env, jclass, jobject applicationContext, jobject out) {
  XrResult result = initializeLoader(applicationContext);
  if (XR_FAILED(result)) return result;

  uint32_t count = 0;
  result = xrEnumerateInstanceExtensionProperties(nullptr, 0, &count, nullptr);
  if (XR_FAILED(result)) return result;

  std::vector<XrExtensionProperties> properties(count, XrExtensionProperties{XR_TYPE_EXTENSION_PROPERTIES, nullptr, {}, 0});
  result = xrEnumerateInstanceExtensionProperties(nullptr, count, &count, properties.data());
  if (XR_FAILED(result)) return result;
  properties.resize(count);

  jclass listClass = env->GetObjectClass(out);
  jmethodID add = env->GetMethodID(listClass, "add", "(Ljava/lang/Object;)Z");
  env->DeleteLocalRef(listClass);
  if (add == nullptr) {
    env->ExceptionClear();
    return XR_ERROR_RUNTIME_FAILURE;
  }
  for (const XrExtensionProperties& property : properties) {
    if (!addString(env, out, add, property.extensionName)) return XR_ERROR_RUNTIME_FAILURE;
  }
  return XR_SUCCESS;
}

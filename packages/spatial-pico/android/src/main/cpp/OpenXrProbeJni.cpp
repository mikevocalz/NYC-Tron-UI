// JNI boundary for OpenXrProbe. Returns the probe as "key\tvalue" lines so
// the Kotlin side owns parsing and the native side owns no Java types.
#include "OpenXrProbe.hpp"

#include <jni.h>

#include <string>
#include <vector>

namespace {

JavaVM* gVm = nullptr;

jobjectArray toJavaLines(JNIEnv* env, const std::vector<std::string>& lines) {
  jclass stringClass = env->FindClass("java/lang/String");
  jobjectArray array = env->NewObjectArray(static_cast<jsize>(lines.size()), stringClass, nullptr);
  for (jsize i = 0; i < static_cast<jsize>(lines.size()); ++i) {
    jstring value = env->NewStringUTF(lines[static_cast<size_t>(i)].c_str());
    env->SetObjectArrayElement(array, i, value);
    env->DeleteLocalRef(value);
  }
  env->DeleteLocalRef(stringClass);
  return array;
}

std::vector<std::string> toLines(const nyctron::spatialpico::OpenXrProbeResult& result) {
  std::vector<std::string> lines;
  auto add = [&lines](const char* key, const std::string& value) {
    if (!value.empty()) lines.push_back(std::string(key) + "\t" + value);
  };
  add("loaderInit", result.loaderInitResult);
  add("enumerate", result.enumerateResult);
  for (const auto& extension : result.extensions) {
    lines.push_back("extension\t" + extension.name + "\t" + std::to_string(extension.version));
  }
  add("createInstance", result.createInstanceResult);
  add("runtimeName", result.runtimeName);
  add("runtimeVersion", result.runtimeVersion);
  add("getSystem", result.getSystemResult);
  add("systemName", result.systemName);
  if (!result.getSystemResult.empty()) lines.push_back("vendorId\t" + std::to_string(result.vendorId));
  for (const auto& mode : result.blendModes) lines.push_back("blendMode\t" + mode);
  return lines;
}

}  // namespace

extern "C" JNIEXPORT jint JNI_OnLoad(JavaVM* vm, void* /*reserved*/) {
  gVm = vm;
  return JNI_VERSION_1_6;
}

extern "C" JNIEXPORT jobjectArray JNICALL
Java_com_nyctron_spatialpico_OpenXrRuntimeProbe_nativeProbe(JNIEnv* env, jclass /*clazz*/, jobject applicationContext,
                                                            jobject activityOrContext) {
  auto result = nyctron::spatialpico::probeOpenXr(gVm, applicationContext, activityOrContext);
  return toJavaLines(env, toLines(result));
}

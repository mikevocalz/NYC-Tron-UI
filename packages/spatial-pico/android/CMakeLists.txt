cmake_minimum_required(VERSION 3.22.1)
project(nyctronspatialpico LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Headers and libopenxr_loader.so come from the prefab in
# org.khronos.openxr:openxr_loader_for_android (see build.gradle).
find_package(OpenXR REQUIRED CONFIG)

add_library(nyctronspatialpico SHARED
  src/main/cpp/OpenXrProbe.cpp
  src/main/cpp/OpenXrProbeJni.cpp
)
target_compile_options(nyctronspatialpico PRIVATE -Wall -Wextra -Werror)
target_link_libraries(nyctronspatialpico PRIVATE OpenXR::openxr_loader log)
# 16 KB page alignment for Android 15+ devices.
target_link_options(nyctronspatialpico PRIVATE "-Wl,-z,max-page-size=16384")

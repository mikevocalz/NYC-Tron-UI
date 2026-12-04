cmake_minimum_required(VERSION 3.22.1)
project(nyctronspatialquest LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Prefab package from org.khronos.openxr:openxr_loader_for_android.
find_package(OpenXR REQUIRED CONFIG)

add_library(nyctronspatialquest SHARED openxr_probe.cpp)
target_compile_definitions(nyctronspatialquest PRIVATE XR_USE_PLATFORM_ANDROID)
target_compile_options(nyctronspatialquest PRIVATE -Wall -Wextra -Werror -fvisibility=hidden)
target_link_libraries(nyctronspatialquest PRIVATE OpenXR::openxr_loader log)
# 16 KB pages (Android 15+), as the loader itself is built.
target_link_options(nyctronspatialquest PRIVATE "-Wl,-z,max-page-size=16384")

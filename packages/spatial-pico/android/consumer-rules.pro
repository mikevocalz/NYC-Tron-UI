# Applied to the app's R8 pass (consumerProguardFiles in build.gradle).
# PicoSpatialSdkRuntime looks these classes up by name with Class.forName to
# tell a build without the PICO Spatial SDK from one with it. If R8 renamed
# or removed them, a release build on PICO OS 6 would report the SDK as not
# linked.
-keep class com.pico.spatial.core.platform.SpatialBuild { public *; }
-keep class com.pico.spatial.core.container.ContextExtKt { public *; }
-keep class com.pico.spatial.ui.platform.resize.SpatialContainerUtils { public *; }
-keep class com.pico.spatial.ui.platform.SpatialLengthConvert { public *; }

# libnyctronspatialpico.so binds Java_com_nyctron_spatialpico_OpenXrRuntimeProbe_nativeProbe.
-keep class com.nyctron.spatialpico.OpenXrRuntimeProbe { native <methods>; }

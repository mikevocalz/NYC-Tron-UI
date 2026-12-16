package com.nyctron.spatialpico;

import android.app.Activity;
import android.content.Context;
import android.view.View;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.pico.spatial.core.container.ContextExtKt;
import com.pico.spatial.core.container.SpaceState;
import com.pico.spatial.core.container.SpatialContainer;
import com.pico.spatial.core.container.SpatialContainerStateEvent;
import com.pico.spatial.core.container.SpatialContainerStateObservable;
import com.pico.spatial.core.container.SpatialContainerStateObserver;
import com.pico.spatial.core.container.SpatialContainerType;
import com.pico.spatial.core.platform.SpatialBuild;
import com.pico.spatial.ui.platform.SpatialLengthConvert;
import com.pico.spatial.ui.platform.resize.SpatialContainerUtils;

/**
 * Every PICO Spatial SDK 6.2.8 call in this module. Java on purpose: the
 * SDK's R8 output keeps Kotlin metadata that marks some JVM-public statics
 * internal, and Kotlin refuses to call them. Java reads only the bytecode.
 *
 * The SDK is compileOnly in this library. The config plugin adds the runtime
 * copy to the app. Callers check {@link PicoSpatialSdkRuntime} first and
 * catch Throwable: a device without the OS 6 framework classes fails with
 * NoClassDefFoundError, not an Exception.
 *
 * Signatures were read with javap from the 6.2.8 AARs
 * (com.pico.spatial.core:core, com.pico.spatial.foundation:foundation,
 * com.pico.spatial.ui:platform).
 */
final class PicoSpatialSdkCalls {
  private PicoSpatialSdkCalls() {}

  static boolean isSpatialPlatform() {
    return SpatialBuild.isSpatialPlatform();
  }

  /** "shared", "full" or "unknown", as the SDK reports the calling app's space. */
  @NonNull
  static String selfSpaceState(@NonNull Context context) {
    SpaceState state = ContextExtKt.getSelfSpaceState(context);
    if (state == SpaceState.SHARED_SPACE) return "shared";
    if (state == SpaceState.FULL_SPACE) return "full";
    return "unknown";
  }

  /** "window", "stage" or "none" for the container hosting this activity. */
  @NonNull
  static String containerType(@NonNull Activity activity) {
    SpatialContainer container = ContextExtKt.retrieveSpatialContainer(activity);
    if (container == null) return "none";
    return container.getType() == SpatialContainerType.STAGE ? "stage" : "window";
  }

  @Nullable
  static String containerName(@NonNull Activity activity) {
    SpatialContainer container = ContextExtKt.retrieveSpatialContainer(activity);
    return container == null ? null : container.getName();
  }

  /** Meters to window pixels at the container's current scale. */
  static int metersToPx(@NonNull View view, double meters) {
    return Math.round(new SpatialLengthConvert(view).meterToPxWithUnScale((float) meters));
  }

  static double pxToMeters(@NonNull View view, int px) {
    return new SpatialLengthConvert(view).pxToMeterWithUnscale((float) px);
  }

  /** True when the SDK accepted the request; not proof the window changed size. */
  static boolean resizeCurrentWindowContainer(@NonNull Context context, int widthPx, int heightPx) {
    return SpatialContainerUtils.INSTANCE.resizeCurrentWindowContainer(context, widthPx, heightPx);
  }

  /** Listener for the container's sighted/focused/staged state; returns the unregister action. */
  @Nullable
  static Runnable observeContainerState(@NonNull Activity activity, @NonNull ContainerStateListener listener) {
    SpatialContainer container = ContextExtKt.retrieveSpatialContainer(activity);
    if (container == null) return null;
    SpatialContainerStateObservable observable = container.getStateObservable();
    SpatialContainerStateObserver observer = (owner, event) -> listener.onState(eventName(event));
    observable.addObserver(observer);
    return () -> observable.removeObserver(observer);
  }

  @NonNull
  private static String eventName(@NonNull SpatialContainerStateEvent event) {
    if (event == SpatialContainerStateEvent.ON_SIGHTED) return "sighted";
    if (event == SpatialContainerStateEvent.ON_UNSIGHTED) return "unsighted";
    if (event == SpatialContainerStateEvent.ON_FOCUSED) return "focused";
    if (event == SpatialContainerStateEvent.ON_UNFOCUSED) return "unfocused";
    if (event == SpatialContainerStateEvent.ON_STAGED) return "staged";
    if (event == SpatialContainerStateEvent.ON_UNSTAGED) return "unstaged";
    return "unknown";
  }

  interface ContainerStateListener {
    void onState(@NonNull String event);
  }
}

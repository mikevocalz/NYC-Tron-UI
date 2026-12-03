package com.nyctron.spatialandroidxr

import android.app.Activity
import androidx.xr.runtime.Session
import androidx.xr.scenecore.SpatialCapability
import java.util.function.Consumer

/**
 * The one running spatial session. Owned by the module on the main thread.
 * [capabilityListener] watches for the Full Space capabilities going away;
 * [setPassthrough] records whether start() changed the passthrough preference
 * so end() puts it back.
 */
class ActiveSpatialSession(
  val mode: SpatialModeKind,
  val activity: Activity,
  val session: Session,
  val capabilityListener: Consumer<Set<SpatialCapability>>,
  val setPassthrough: Boolean,
)

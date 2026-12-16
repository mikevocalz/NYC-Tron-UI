package com.margelo.nitro.nyctron.layouts

import androidx.annotation.Keep
import androidx.core.util.Consumer
import androidx.fragment.app.FragmentActivity
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter
import androidx.window.layout.WindowInfoTracker
import androidx.window.layout.WindowLayoutInfo
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

/**
 * NitroUI side of reserved regions, ported from @nyc-tron/reserved-regions
 * (NYCTronReservedRegionsModule.kt). Android has no reserved-region API, so
 * Jetpack WindowManager FoldingFeatures become "division" regions with the
 * posture metadata WindowManager reports. There is no continuous hinge angle
 * and this does not invent one.
 *
 * Threading: NitroUI runs JS and these entry points on the main Looper, and
 * WindowManager delivers on the main executor, so all state is main-thread.
 * The Activity can be replaced on a configuration change; [ActivityAttachment]
 * moves the WindowManager subscription to the new one.
 */
@Keep
@DoNotStrip
class HybridReservedRegions : HybridReservedRegionsSpec(), ActivityAttachment {
  private val listeners = RegionListeners()
  private var observation: Observation? = null

  // AndroidX owns registrations per adapter. Give every attachment its own
  // callback so a queued delivery cannot reach a replacement Activity.
  private inner class Observation(val activity: FragmentActivity) {
    val adapter = WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(activity))
    val consumer = Consumer<WindowLayoutInfo> { info ->
      if (observation === this) listeners.emit(info.toReservedRegionRecords(activity))
    }
  }

  init {
    AndroidHost.register(this)
  }

  override fun query(): Promise<Array<ReservedRegionRecord>> {
    val activity = currentActivity() ?: return Promise.resolved(emptyArray())
    return WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(activity)).firstLayoutRecords(activity)
  }

  override fun addOnChangedListener(listener: Callback<(regions: Array<ReservedRegionRecord>) -> Unit>): ListenerSubscription {
    val subscription = listeners.add(listener) { if (listeners.isEmpty) stopObserving() }
    currentActivity()?.let(::observe)
    return subscription
  }

  override fun windowControlsInsets(): Promise<WindowControlsInsetsRecord> {
    // Android has no system window controls inside the app window.
    return Promise.resolved(WindowControlsInsetsRecord(0.0, 0.0, 0.0))
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    if (!listeners.isEmpty) observe(activity)
  }

  override fun onActivityDetached() {
    stopObserving()
  }

  private fun currentActivity(): FragmentActivity? = try {
    AndroidHost.activity
  } catch (_: IllegalStateException) {
    null
  }

  private fun observe(activity: FragmentActivity) {
    if (observation?.activity === activity) return
    stopObserving()
    val next = Observation(activity)
    observation = next
    next.adapter.addWindowLayoutInfoListener(activity, activity.mainExecutor, next.consumer)
  }

  private fun stopObserving() {
    val previous = observation ?: return
    observation = null
    previous.adapter.removeWindowLayoutInfoListener(previous.consumer)
  }

  companion object : HybridReservedRegionsSpec.Companion {
    override fun constructor() = HybridReservedRegions()
  }
}

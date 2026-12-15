package com.margelo.nitro.nyctron.layouts

import androidx.core.util.Consumer
import androidx.fragment.app.FragmentActivity
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter
import androidx.window.layout.WindowLayoutInfo
import com.margelo.nitro.core.Promise

/**
 * The Activity's current window layout as region records. WindowManager
 * publishes layouts as a stream whose first value is the current one, so
 * this subscribes, resolves with that value and unsubscribes. Main Looper.
 */
internal fun WindowInfoTrackerCallbackAdapter.firstLayoutRecords(
  activity: FragmentActivity,
): Promise<Array<ReservedRegionRecord>> {
  val promise = Promise<Array<ReservedRegionRecord>>()
  var settled = false
  lateinit var consumer: Consumer<WindowLayoutInfo>
  consumer = Consumer { info ->
    if (settled) return@Consumer
    settled = true
    removeWindowLayoutInfoListener(consumer)
    promise.resolve(info.toReservedRegionRecords(activity))
  }
  addWindowLayoutInfoListener(activity, activity.mainExecutor, consumer)
  return promise
}

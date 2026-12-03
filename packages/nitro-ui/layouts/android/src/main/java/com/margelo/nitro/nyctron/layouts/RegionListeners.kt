package com.margelo.nitro.nyctron.layouts

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget

/** JS listeners for region changes. Main Looper only. */
internal class RegionListeners {
  private val listeners = LinkedHashMap<Int, Callback<(regions: Array<ReservedRegionRecord>) -> Unit>>()
  private var nextId = 0

  val isEmpty: Boolean get() = listeners.isEmpty()

  fun add(
    listener: Callback<(regions: Array<ReservedRegionRecord>) -> Unit>,
    onRemoved: () -> Unit,
  ): ListenerSubscription {
    val id = nextId++
    listeners[id] = listener
    val remove: Callback<() -> Unit> = Callback.native {
      if (listeners.remove(id) != null) onRemoved()
    }
    return ListenerSubscription(remove)
  }

  fun emit(records: Array<ReservedRegionRecord>) {
    for (listener in listeners.values.toList()) listener.callAndForget(records)
  }
}

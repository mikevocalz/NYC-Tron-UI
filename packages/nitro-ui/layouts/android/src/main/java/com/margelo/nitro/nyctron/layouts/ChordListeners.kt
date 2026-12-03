package com.margelo.nitro.nyctron.layouts

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget

/** JS chord listeners of one HardwareKeys object. Main Looper only. */
internal class ChordListeners {
  private val listeners = LinkedHashMap<Int, Callback<(chord: KeyChordRecord) -> Unit>>()
  private var nextId = 0

  fun add(listener: Callback<(chord: KeyChordRecord) -> Unit>): ListenerSubscription {
    val id = nextId++
    listeners[id] = listener
    val remove: Callback<() -> Unit> = Callback.native { listeners.remove(id) }
    return ListenerSubscription(remove)
  }

  fun emit(chord: KeyChordRecord) {
    for (listener in listeners.values.toList()) listener.callAndForget(chord)
  }
}

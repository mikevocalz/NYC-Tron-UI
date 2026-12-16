package com.margelo.nitro.nyctron.layouts

import android.os.Build
import android.view.KeyEvent
import androidx.annotation.Keep
import androidx.fragment.app.FragmentActivity
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Callback
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

/**
 * NitroUI side of hardware keys, ported from @nyc-tron/hardware-keys
 * (NYCTronHardwareKeysModule.kt). Listens for key events no view handled and
 * sends the ones matching a registered binding to JS, consuming them; while
 * recording it sends and consumes every key.
 *
 * Threading: NitroUI calls in on the main Looper and ViewRootImpl delivers
 * unhandled keys there, so the bindings, the recording flag and the attacher
 * are main-thread state. A replaced Activity is picked up through
 * [ActivityAttachment].
 */
@Keep
@DoNotStrip
class HybridHardwareKeys : HybridHardwareKeysSpec(), ActivityAttachment {
  private var bindings: Array<KeyBindingRecord> = emptyArray()
  private var recording = false
  private val listeners = ChordListeners()
  private val attacher: UnhandledKeyAttacher? =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) UnhandledKeyAttacher(::onKey) else null

  init {
    AndroidHost.register(this)
  }

  /** The unhandled-key listener needs Android 9 (API 28). */
  override val isSupported: Boolean
    get() = attacher != null

  override fun setBindings(bindings: Array<KeyBindingRecord>) {
    this.bindings = bindings
    refresh()
  }

  override fun setRecording(active: Boolean) {
    recording = active
    refresh()
  }

  override fun addOnChordListener(listener: Callback<(chord: KeyChordRecord) -> Unit>): ListenerSubscription {
    return listeners.add(listener)
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    refresh()
  }

  override fun onActivityDetached() {
    attacher?.detachAll()
  }

  // Attach while anything wants keys; detach when nothing does.
  private fun refresh() {
    val attacher = attacher ?: return
    if (bindings.isEmpty() && !recording) {
      attacher.detachAll()
      return
    }
    val activity = try {
      AndroidHost.activity
    } catch (_: IllegalStateException) {
      null
    }
    attacher.attachAll(activity)
  }

  // Key-up is consumed with its key-down so no view sees half of a press.
  private fun onKey(event: KeyEvent): Boolean {
    val chord = event.toKeyChordRecord(recording) ?: return false
    if (recording) {
      if (event.action == KeyEvent.ACTION_DOWN) listeners.emit(chord)
      return true
    }
    if (bindings.none { it.matches(chord) }) return false
    if (event.action == KeyEvent.ACTION_DOWN) listeners.emit(chord)
    return true
  }

  companion object : HybridHardwareKeysSpec.Companion {
    override fun constructor() = HybridHardwareKeys()
  }
}

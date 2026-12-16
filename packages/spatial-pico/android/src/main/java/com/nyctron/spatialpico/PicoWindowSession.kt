package com.nyctron.spatialpico

import android.app.Activity
import android.view.View

/**
 * One window session on the WindowContainer that hosts the React activity.
 * Main thread only: it is created, resized and closed from the module's
 * main-thread scope, and the SDK and View callbacks it registers arrive there.
 *
 * Opening records the root view's size, resizes the container to the
 * requested meters and reports every size the root view then measures.
 * Closing restores the recorded size and unregisters everything.
 */
internal class PicoWindowSession(
  private val activity: Activity,
  private val emit: (SessionEventRecord) -> Unit,
) {
  private val root: View = activity.window.decorView
  private val originalWidthPx = root.width
  private val originalHeightPx = root.height
  private var lastWidthPx = root.width
  private var lastHeightPx = root.height
  private var stopContainerObserver: Runnable? = null
  private var closed = false

  private val layoutListener = View.OnLayoutChangeListener { view, _, _, _, _, _, _, _, _ ->
    val width = view.width
    val height = view.height
    if (width == lastWidthPx && height == lastHeightPx) return@OnLayoutChangeListener
    lastWidthPx = width
    lastHeightPx = height
    emit(
      SessionEventRecord(
        type = "resized",
        widthPx = width.toDouble(),
        heightPx = height.toDouble(),
        widthMeters = runCatching { PicoSpatialSdkCalls.pxToMeters(view, width) }.getOrDefault(0.0),
        heightMeters = runCatching { PicoSpatialSdkCalls.pxToMeters(view, height) }.getOrDefault(0.0),
      ),
    )
  }

  val isClosed: Boolean
    get() = closed

  fun open(widthMeters: Double, heightMeters: Double): WindowRecord {
    root.addOnLayoutChangeListener(layoutListener)
    stopContainerObserver = runCatching {
      PicoSpatialSdkCalls.observeContainerState(activity) { event ->
        when (event) {
          "unsighted" -> emit(SessionEventRecord(type = "paused", reason = "hidden"))
          "sighted" -> emit(SessionEventRecord(type = "resumed"))
        }
      }
    }.getOrNull()
    return resize(widthMeters, heightMeters)
  }

  fun resize(widthMeters: Double, heightMeters: Double): WindowRecord {
    check(!closed) { "Window session already closed" }
    val widthPx = PicoSpatialSdkCalls.metersToPx(root, widthMeters)
    val heightPx = PicoSpatialSdkCalls.metersToPx(root, heightMeters)
    return request(widthPx, heightPx)
  }

  /** Restores the size recorded at open. Idempotent. */
  fun close(): WindowRecord {
    if (closed) return WindowRecord(accepted = true, containerName = containerName())
    closed = true
    val record = request(originalWidthPx, originalHeightPx)
    root.removeOnLayoutChangeListener(layoutListener)
    stopContainerObserver?.run()
    stopContainerObserver = null
    return record
  }

  private fun request(widthPx: Int, heightPx: Int): WindowRecord {
    val result = runCatching { PicoSpatialSdkCalls.resizeCurrentWindowContainer(activity, widthPx, heightPx) }
    return WindowRecord(
      accepted = result.getOrDefault(false),
      error = result.exceptionOrNull()?.let { "${it.javaClass.name}: ${it.message}" } ?: "",
      containerName = containerName(),
      requestedWidthPx = widthPx.toDouble(),
      requestedHeightPx = heightPx.toDouble(),
      currentWidthPx = root.width.toDouble(),
      currentHeightPx = root.height.toDouble(),
    )
  }

  private fun containerName(): String =
    runCatching { PicoSpatialSdkCalls.containerName(activity) }.getOrNull() ?: ""
}

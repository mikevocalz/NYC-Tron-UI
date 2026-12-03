import { Android, iOS, type HybridObject } from 'nitro-core'
import type { ListenerSubscription } from './ListenerSubscription'
import type { ReservedRegionRecord } from './ReservedRegionRecord'
import type { WindowControlsInsetsRecord } from './WindowControlsInsetsRecord'

export * from '#nitro/ReservedRegions'

/**
 * Fold and camera geometry of the NitroUI window. iOS 27.1 reads
 * `UIView.reservedRegions(kind:options:)` on the key root view; Android maps
 * Jetpack WindowManager FoldingFeatures to "division" regions.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridReservedRegions' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridReservedRegions' } })
export declare class ReservedRegions extends HybridObject {
  public constructor()
  /** The current regions. Empty without a fold, before iOS 27.1, or with no window yet. */
  query(): Promise<ReservedRegionRecord[]>
  /**
   * Observes region changes. Android reports every WindowLayoutInfo change.
   * UIKit publishes no change notification, so iOS re-reads the regions after
   * each layout and safe-area pass of the key window and reports a changed
   * list; a read made during a fold's resize can still be the previous panel's.
   */
  addOnChangedListener(listener: (regions: ReservedRegionRecord[]) => void): ListenerSubscription
  /** iPadOS 26 window controls; zeros elsewhere. */
  windowControlsInsets(): Promise<WindowControlsInsetsRecord>
}

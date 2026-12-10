import type { RegionMargins } from './RegionMargins'

/**
 * One reserved region of the window, window-relative, in layout units.
 * Mirrors `ReservedRegion` in `@nyc-tron/core/folds`. `kind` is "division"
 * or "occlusion". The four optional fields are Jetpack WindowManager
 * FoldingFeature metadata; UIKit regions leave them unset.
 */
export interface ReservedRegionRecord {
  kind: string
  x: number
  y: number
  width: number
  height: number
  margins: RegionMargins
  active: boolean
  orientation?: string
  state?: string
  occlusionType?: string
  separating?: boolean
}

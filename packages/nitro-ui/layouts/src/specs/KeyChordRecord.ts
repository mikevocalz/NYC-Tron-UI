/** One hardware keydown. Modifier fields are the physical keys. */
export interface KeyChordRecord {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  shiftKey: boolean
  isRepeat: boolean
  /** Delivered by an active recording rather than a registered binding. */
  recording: boolean
}

/**
 * One binding the app asks the platform to intercept. `binding` is the
 * portable string ("Mod+Shift+S"); `key` is its canonical key ("S",
 * "ArrowUp", "F5"). On Apple hardware `mod` is Command, elsewhere Control.
 */
export interface KeyBindingRecord {
  binding: string
  key: string
  mod: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
  /** Shown in the iPad Command-key overlay. */
  title: string
  /** False for text editing chords, so a focused field keeps them. */
  overridesSystem: boolean
}

import { Android, iOS, type HybridObject } from 'nitro-core'
import type { ListenerSubscription } from './ListenerSubscription'
import type { KeyBindingRecord } from './KeyBindingRecord'
import type { KeyChordRecord } from './KeyChordRecord'

export * from '#nitro/HardwareKeys'

/**
 * Hardware keyboard input for the NitroUI window. iOS registers UIKeyCommands
 * on the key window's root view controller (they appear in the iPad
 * Command-key overlay) and reads UIPress keys while recording. Android 9+
 * listens for key events no view handled.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridHardwareKeys' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridHardwareKeys' } })
export declare class HardwareKeys extends HybridObject {
  public constructor()
  /** False before Android 9, which has no unhandled-key listener. */
  readonly isSupported: boolean
  /** Replaces the intercepted bindings. */
  setBindings(bindings: KeyBindingRecord[]): void
  /** While recording, every keydown reaches the chord listeners with `recording: true`. */
  setRecording(active: boolean): void
  /** Observes matched bindings and, while recording, every keydown. */
  addOnChordListener(listener: (chord: KeyChordRecord) => void): ListenerSubscription
}

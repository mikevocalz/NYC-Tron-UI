// Records crossing the HardwareKeys boundary. Pure, so node tests cover them.
import type { KeyChord } from "@nyc-tron/ui/components/shell/shortcut-model";
import type { NativeKeyBinding } from "@nyc-tron/ui/components/shell/keyboard-map";
import { createBindingRegistry as createSharedBindingRegistry } from "@nyc-tron/core/binding-registry";
import type { KeyBindingRecord } from "./specs/KeyBindingRecord.ts";
import type { KeyChordRecord } from "./specs/KeyChordRecord.ts";

/** A keyboard-map binding as the native record. Copies fields; nothing is renamed. */
export function toKeyBindingRecord(binding: NativeKeyBinding): KeyBindingRecord {
  return {
    binding: binding.binding, key: binding.key, mod: binding.mod, ctrl: binding.ctrl,
    alt: binding.alt, shift: binding.shift, title: binding.title,
    overridesSystem: binding.overridesSystem,
  };
}

/**
 * Union of the bindings every mounted hook asked for, pushed to native as one
 * list. Two hooks never clobber each other's registrations, and the first one
 * registered keeps the title the iPad overlay shows.
 */
export function createBindingRegistry(push: (bindings: KeyBindingRecord[]) => void): {
  register(bindings: readonly KeyBindingRecord[]): { remove(): void };
} {
  return createSharedBindingRegistry<KeyBindingRecord>(push);
}

/** The keyboard-map chord for a native keydown. */
export function toKeyChord(record: KeyChordRecord): KeyChord {
  return {
    key: record.key, ctrlKey: record.ctrlKey, metaKey: record.metaKey,
    altKey: record.altKey, shiftKey: record.shiftKey,
  };
}

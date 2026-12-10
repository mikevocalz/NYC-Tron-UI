// Records crossing the HardwareKeys boundary. Pure, so node tests cover them.
import type { KeyChord } from "@nyc-tron/ui/components/shell/shortcut-model";
import type { NativeKeyBinding } from "@nyc-tron/ui/components/shell/keyboard-map";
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
export function createBindingRegistry(push: (bindings: KeyBindingRecord[]) => void) {
  const sets = new Map<symbol, readonly KeyBindingRecord[]>();
  const flush = () => {
    const merged = new Map<string, KeyBindingRecord>();
    for (const list of sets.values()) for (const b of list) if (!merged.has(b.binding)) merged.set(b.binding, b);
    push([...merged.values()]);
  };
  return {
    register(bindings: readonly KeyBindingRecord[]): { remove(): void } {
      const token = Symbol("bindings");
      sets.set(token, bindings);
      flush();
      let live = true;
      return { remove() { if (!live) return; live = false; sets.delete(token); flush(); } };
    },
  };
}

/** The keyboard-map chord for a native keydown. */
export function toKeyChord(record: KeyChordRecord): KeyChord {
  return {
    key: record.key, ctrlKey: record.ctrlKey, metaKey: record.metaKey,
    altKey: record.altKey, shiftKey: record.shiftKey,
  };
}

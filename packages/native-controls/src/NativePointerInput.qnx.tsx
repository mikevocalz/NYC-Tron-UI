import {useEffect, useRef} from 'react';
import {View, type GestureResponderEvent, type ViewProps} from 'react-native';
import type {NativePointerInputProps} from './NativePointerInput.types.js';
import type {PointerKeyEvent, PointerSample} from './pointer-input.js';
export type {NativePointerInputProps} from './NativePointerInput.types.js';

type SurfaceKeyEvent = Parameters<NonNullable<ViewProps['onKeyDown']>>[0];

/**
 * QtTouchDispatcher sends both mouse drags and touchscreen contacts as Fabric
 * touches. The two can share ID zero and force is a constant, so preserve the
 * reported touch stream without inferring a mouse, stylus or pressure.
 * Key callbacks require a host that registers View key events.
 */
export function NativePointerInput({width, height, label, onBatch, onKey}: NativePointerInputProps) {
  const contacts = useRef(new Map<number, PointerSample>());
  const keys = useRef(new Map<string, PointerKeyEvent>());
  const callbacks = useRef({onBatch, onKey});
  callbacks.current = {onBatch, onKey};

  function cancel() {
    const pending = [...contacts.current.values()];
    const held = [...keys.current.values()];
    contacts.current.clear();
    keys.current.clear();
    for (const point of pending) {
      callbacks.current.onBatch({phase: 'cancel', samples: [point], predicted: []});
    }
    for (const key of held) callbacks.current.onKey?.({...key, phase: 'up', repeat: false});
  }
  useEffect(() => cancel, []);

  function touch(phase: 'down' | 'move' | 'up' | 'cancel', event: GestureResponderEvent) {
    const {nativeEvent} = event;
    for (const point of nativeEvent.changedTouches) {
      if (point.target !== nativeEvent.target) continue;
      const pointerId = point.identifier;
      if (phase !== 'down' && !contacts.current.has(pointerId)) continue;
      const sample: PointerSample = {
        pointerId, kind: 'touch', x: point.locationX, y: point.locationY,
        timestampMs: point.timestamp, pressure: null, tiltX: null, tiltY: null, buttons: 0,
      };
      if (phase === 'up' || phase === 'cancel') contacts.current.delete(pointerId);
      else contacts.current.set(pointerId, sample);
      onBatch({phase, samples: [sample], predicted: []});
    }
  }

  function key(phase: PointerKeyEvent['phase'], {nativeEvent: event}: SurfaceKeyEvent) {
    const value: PointerKeyEvent = {
      phase, key: event.key, code: event.code, shift: event.shiftKey, alt: event.altKey,
      control: event.ctrlKey, meta: event.metaKey, repeat: event.repeat ?? false,
    };
    if (phase === 'down') keys.current.set(value.code, value);
    else keys.current.delete(value.code);
    onKey?.(value);
  }

  if (![width, height].every(value => Number.isFinite(value) && value > 0 && value <= 16384) || !label.trim()) {
    throw new RangeError('NativePointerInput needs positive dimensions up to 16384 and an accessible label.');
  }
  return (
    <View collapsable={false} accessible accessibilityLabel={label} focusable tabIndex={0}
      style={{width, height}} onStartShouldSetResponder={() => true}
      onTouchStart={event => touch('down', event)} onTouchMove={event => touch('move', event)}
      onTouchEnd={event => touch('up', event)} onTouchCancel={event => touch('cancel', event)}
      onKeyDown={event => key('down', event)} onKeyUp={event => key('up', event)}
      onBlur={cancel} onResponderTerminate={cancel} />
  );
}

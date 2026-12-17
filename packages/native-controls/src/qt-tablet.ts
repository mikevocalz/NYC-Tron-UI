import type {PointerBatch, PointerSample} from './pointer-input.ts';

type TabletEvent = PointerSample & {target: number; phase: PointerBatch['phase']};

function isTabletEvent(event: unknown, tag: number): event is TabletEvent {
  if (event === null || typeof event !== 'object') return false;
  const e = event as TabletEvent;
  return e.target === tag && e.kind === 'pen' && Number.isSafeInteger(e.pointerId)
    && ['hover', 'hover-exit', 'down', 'move', 'up', 'cancel'].includes(e.phase)
    && Number.isFinite(e.x) && Number.isFinite(e.y)
    && Number.isFinite(e.timestampMs) && e.timestampMs >= 0
    && Number.isSafeInteger(e.buttons) && e.buttons >= 0
    && (e.pressure === null || Number.isFinite(e.pressure) && e.pressure >= 0 && e.pressure <= 1)
    && [e.tiltX, e.tiltY].every(angle => angle === null || Number.isFinite(angle) && Math.abs(angle) <= 90);
}

/** One Fabric surface. The native hit test supplies target-local logical pixels. */
export function createTabletSession(tag: number, send: (batch: PointerBatch) => void) {
  const active = new Map<number, PointerSample>();
  const hovering = new Map<number, PointerSample>();
  let closed = false;
  function emit(phase: PointerBatch['phase'], point: PointerSample) {
    send({phase, samples: [point], predicted: []});
  }
  function cancel() {
    const contacts = [...active.values()];
    const hovers = [...hovering.values()];
    active.clear();
    hovering.clear();
    for (const point of contacts) emit('cancel', point);
    for (const point of hovers) emit('hover-exit', point);
  }
  return {
    cancel,
    dispose() { closed = true; cancel(); },
    receive(event: unknown) {
      if (closed || !isTabletEvent(event, tag)) return;
      const {phase, pointerId, x, y, timestampMs, pressure, tiltX, tiltY, buttons} = event;
      const point: PointerSample = {kind: 'pen', pointerId, x, y, timestampMs, pressure, tiltX, tiltY, buttons};
      const previous = active.get(pointerId);
      if (previous && previous.timestampMs > timestampMs) return;
      switch (phase) {
        case 'down':
          if (previous) return;
          active.set(pointerId, point);
          break;
        case 'move':
          if (!previous) return;
          active.set(pointerId, point);
          break;
        case 'up':
        case 'cancel':
          if (!active.delete(pointerId)) return;
          if (phase === 'cancel') hovering.delete(pointerId);
          break;
        case 'hover':
          if (previous) return;
          hovering.set(pointerId, point);
          break;
        case 'hover-exit':
          if (!hovering.delete(pointerId)) return;
          break;
      }
      emit(phase, point);
    },
  };
}

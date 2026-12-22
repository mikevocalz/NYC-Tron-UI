import test from 'node:test';
import assert from 'node:assert/strict';
import {createTabletSession} from '../src/qt-tablet.ts';
import {createPointerRouter} from '../src/pointer-input.ts';
import {previewP3} from '../src/qt-p3-preview.ts';

const pen = {target: 28, pointerId: -2, kind: 'pen', x: 5, y: 8, pressure: 0,
  tiltX: -14, tiltY: null, timestampMs: 10, buttons: 1, phase: 'down'};

test('Qt tablet events retain zero pressure, unknown tilt and local points for the target', () => {
  const batches = [];
  const session = createTabletSession(28, event => batches.push(event));
  session.receive({...pen, target: 30});
  session.receive({...pen, kind: 'touch'});
  session.receive({...pen, pressure: 1.1});
  session.receive({...pen, tiltY: -91});
  session.receive({...pen, timestampMs: NaN});
  session.receive({...pen, phase: 'move'});
  assert.equal(batches.length, 0);
  session.receive(pen);
  session.receive(pen);
  session.receive({...pen, phase: 'move', timestampMs: 12, x: -3, pressure: 0.4, tiltY: 29});
  session.receive({...pen, phase: 'up', timestampMs: 11});
  session.receive({...pen, phase: 'up', timestampMs: 13, buttons: 0});
  session.dispose();
  assert.deepEqual(batches.map(b => b.phase), ['down','move','up']);
  const {target,phase,...sample} = pen;
  assert.deepEqual(batches[0], {phase, samples: [sample], predicted: []});
  assert.equal(batches[1].samples[0].pressure, 0.4);
  assert.equal(batches[1].samples[0].tiltY, 29);
  assert.equal(batches[1].samples[0].x, -3);
});

test('Qt hover rejects palms and cancellation clears the stroke and hover owners', () => {
  const strokes = [];
  const router = createPointerRouter({onStroke: stroke => strokes.push(stroke.phase)});
  const session = createTabletSession(28, router.handleBatch);
  const touch = {phase:'down', samples:[{...pen, pointerId:0, kind:'touch'}], predicted:[]};
  router.handleBatch(touch);
  session.receive({...pen, phase:'hover', pressure:null, buttons:0});
  router.handleBatch(touch);
  session.receive(pen);
  session.cancel();
  session.receive({...pen, phase:'move'});
  router.handleBatch(touch);
  assert.deepEqual(strokes, ['down','cancel','down','cancel','down']);
  session.dispose();
  session.receive(pen);
  assert.equal(strokes.length, 5);
});

test('Qt input disposes an active stroke once and ignores late events', () => {
  const phases = [];
  const session = createTabletSession(28, batch => phases.push(batch.phase));
  session.receive(pen);
  session.dispose();
  session.dispose();
  session.receive(pen);
  assert.deepEqual(phases, ['down','cancel']);
});

test('P3 preview clips converted primaries and preserves neutral brightness', () => {
  assert.equal(previewP3(0, 0, 1), 'rgb(255,255,255)');
  assert.equal(previewP3(90, 0, 0.5), 'rgb(128,128,128)');
  assert.equal(previewP3(190, 1, 0), 'rgb(0,0,0)');
  assert.equal(previewP3(30, 1, 1), 'rgb(255,118,0)');
  assert.equal(previewP3(0, 0.5, 1), 'rgb(255,118,123)');
  assert.equal(previewP3(210, 0.75, 0.8), 'rgb(0,130,210)');
  assert.equal(previewP3(150, 1, 1), 'rgb(0,255,110)');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowedDay, dayKey, pickerDate } from './CalendarDatePicker.types.ts';
test('civil days round-trip without a UTC date conversion', () => {
  for (const day of ['2026-03-08','2026-11-01','2028-02-29']) assert.equal(dayKey(pickerDate(day)!), day);
});
test('rejects impossible dates and enforces inclusive bounds', () => {
  assert.equal(pickerDate('2026-02-29'), undefined);
  assert.equal(pickerDate('2026-13-01'), undefined);
  assert.equal(allowedDay('2026-11-30','2026-11-30','2026-12-01'), true);
  assert.equal(allowedDay('2026-11-29','2026-11-30'), false);
});

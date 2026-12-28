// calendar-model now reads @nyc-tron/core/civil-date. The previous
// validation is kept here verbatim and compared across years, months and days.
import test from "node:test";
import assert from "node:assert/strict";
import { allowedDay, dateBounds, isCivilDay } from "../src/components/calendar-model.ts";

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function legacyIsCivilDay(value) {
  const match = DAY.exec(value);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const limit = monthDays[month - 1];
  return year > 0 && limit !== undefined && day > 0 && day <= limit + (month === 2 && leap ? 1 : 0);
}
function legacyDateBounds(props) {
  const min = props.minimumDate ?? props.min;
  const max = props.maximumDate ?? props.max;
  if ((min !== undefined && !legacyIsCivilDay(min)) || (max !== undefined && !legacyIsCivilDay(max)) || (min && max && min > max)) {
    throw new RangeError("CalendarDatePicker requires valid chronological date bounds");
  }
  return { min, max };
}
const legacyAllowedDay = (value, min, max) =>
  legacyIsCivilDay(value) && (min === undefined || value >= min) && (max === undefined || value <= max);
const outcome = fn => { try { return { value: fn() }; } catch (error) { return { error: error.name + ": " + error.message }; } };

const pad = (n, w = 2) => String(n).padStart(w, "0");
const samples = ["", "2026-1-01", "abcd-ef-gh", "20260101", "2026-01-01T00:00"];
for (const year of [0, 1, 1900, 2000, 2024, 2026, 9999]) for (let month = 0; month <= 13; month++) {
  for (const day of [0, 1, 28, 29, 30, 31, 32]) samples.push(`${pad(year, 4)}-${pad(month)}-${pad(day)}`);
}

test("isCivilDay and allowedDay answer as before", () => {
  const bounds = [[undefined, undefined], ["2000-02-29", undefined], [undefined, "2024-12-31"], ["2024-01-01", "2026-06-30"]];
  for (const value of samples) {
    assert.equal(isCivilDay(value), legacyIsCivilDay(value), value);
    for (const [min, max] of bounds) assert.equal(allowedDay(value, min, max), legacyAllowedDay(value, min, max), value);
  }
});

test("dateBounds returns and throws as before", () => {
  const ends = [undefined, "", "2026-02-29", "2024-02-29", "2026-12-01", "2026-12-31"];
  for (const min of ends) for (const max of ends) for (const legacy of [false, true]) {
    const props = legacy ? { min, max } : { minimumDate: min, maximumDate: max, min: "2026-01-01" };
    assert.deepEqual(outcome(() => dateBounds(props)), outcome(() => legacyDateBounds(props)), JSON.stringify(props));
  }
});

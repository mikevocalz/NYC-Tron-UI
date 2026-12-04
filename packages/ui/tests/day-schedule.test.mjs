import assert from "node:assert/strict";
import test from "node:test";
import { dayScheduleModel, formatScheduleMinute } from "../src/components/data/day-schedule-model.ts";

const event = (id, startMinute, endMinute, extra = {}) => ({
  id, startMinute, endMinute, resourceId: "desk", resourceLabel: "Front desk", title: id, ...extra,
});

test("overlap clusters use independent lane counts and release lanes at their endpoint", () => {
  const result = dayScheduleModel([
    event("later", 680, 690), event("ends-touch", 610, 660),
    event("short", 580, 610), event("long", 570, 650), event("same time", 580, 600, {
      resourceId: "lab", resourceLabel: "Lab", timeZone: "Europe/London",
    }),
  ]);
  assert.deepEqual(result.resources.find(group => group.id === "desk").entries.map(({ id, lane, laneCount }) => [id, lane, laneCount]),
    [["long", 0, 2], ["short", 1, 2], ["ends-touch", 1, 2], ["later", 0, 1]]);
  assert.equal(result.resources[1].timeZone, "Europe/London");
  assert.equal(result.resources[1].entries[0].laneCount, 1);
  assert.equal(result.omitted, 0);
});

test("wrong minutes, duplicate records and conflicting resource time zones are accounted for", () => {
  const result = dayScheduleModel([
    event("open", 0, 60), event("open", 60, 61), event("bad", -1, 0), event("partial", 60.5, 61),
    event("wrong zone", 80, 90, { timeZone: "Europe/London" }),
    event("close", 1439, 1440), event("zero", 1440, 1440),
  ]);
  assert.equal(result.omitted, 5);
  assert.equal(result.startHour, 0);
  assert.equal(result.endHour, 24);
  assert.deepEqual(result.resources[0].entries.map(e => e.id), ["open", "close"]);
  assert.equal(formatScheduleMinute(0), "00:00");
  assert.equal(formatScheduleMinute(1439), "23:59");
  assert.equal(formatScheduleMinute(1440), "24:00");
});

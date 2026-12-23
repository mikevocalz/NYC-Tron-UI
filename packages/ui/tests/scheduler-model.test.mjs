import assert from "node:assert/strict";
import test from "node:test";
import {
  proposeScheduleMove, proposeScheduleResize, resolveSchedulerPresentation,
  resourceIndexForDrag, snapScheduleMinute,
} from "../src/components/data/scheduler-model.ts";

const event = { id:"session-1", resourceId:"tutor-a", resourceLabel:"Tutor A", title:"Math", startMinute:600, endMinute:660 };

test("snap uses nearest configured interval",()=>{
  assert.equal(snapScheduleMinute(607,15),600);
  assert.equal(snapScheduleMinute(608,15),615);
  assert.equal(snapScheduleMinute(607,5),605);
});

test("move preserves duration, snaps and clamps within the day",()=>{
  assert.deepEqual(proposeScheduleMove(event,17,"tutor-b",15),{...event,resourceId:"tutor-b",startMinute:615,endMinute:675});
  assert.deepEqual(proposeScheduleMove(event,-900,"tutor-a",15),{...event,startMinute:0,endMinute:60});
  assert.deepEqual(proposeScheduleMove(event,900,"tutor-a",15),{...event,startMinute:1380,endMinute:1440});
});

test("resize start and end preserve the opposite edge and minimum duration",()=>{
  assert.deepEqual(proposeScheduleResize(event,"start",25,15),{...event,startMinute:630});
  assert.deepEqual(proposeScheduleResize(event,"end",-90,15,15),{...event,endMinute:615});
  assert.deepEqual(proposeScheduleResize(event,"end",900,15),{...event,endMinute:1440});
});

test("invalid intervals, durations and geometry fail closed",()=>{
  assert.throws(()=>snapScheduleMinute(4,0),RangeError);
  assert.throws(()=>proposeScheduleMove({...event,endMinute:600},5,"tutor-a"),RangeError);
  assert.throws(()=>proposeScheduleResize(event,"start",0,15,90),RangeError);
  assert.throws(()=>resourceIndexForDrag(0,2,0,3),RangeError);
});

test("resource drag stays within available columns",()=>{
  assert.equal(resourceIndexForDrag(1,240,240,4),2);
  assert.equal(resourceIndexForDrag(0,-900,240,4),0);
  assert.equal(resourceIndexForDrag(3,900,240,4),3);
});

test("responsive mode follows the measured pane width",()=>{
  assert.equal(resolveSchedulerPresentation(375),"agenda");
  assert.equal(resolveSchedulerPresentation(619),"agenda");
  assert.equal(resolveSchedulerPresentation(620),"timeline");
  assert.equal(resolveSchedulerPresentation(900),"timeline");
});

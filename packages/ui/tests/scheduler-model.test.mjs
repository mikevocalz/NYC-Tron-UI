import assert from "node:assert/strict";
import test from "node:test";
import {
  assignSchedulerLanes, columnsForSchedulerView, currentTimeOffset, eventRect,
  eventsOverlap, proposeScheduleMove, proposeScheduleResize, resolveSchedulerColumns,
  resolveZonedInstant, schedulerDayKey, schedulerWeekStart, schedulerGridHeight, zonedMinutesOfDay,
} from "../src/components/data/scheduler-model.ts";

const zone="America/New_York";
const day={
  dayStart:new Date("2026-06-15T04:00:00.000Z"),
  timeZone:zone,startHour:8,endHour:20,
  resources:[{id:"tutor-a",label:"Tutor A"},{id:"tutor-b",label:"Tutor B"}],
  events:[],
};
const event=(id,start,end,resourceId="tutor-a")=>({
  id,resourceId,title:id,start:new Date(start),end:new Date(end),kind:"lesson",
});

test("zoned minutes use the IANA zone and follow DST",()=>{
  assert.equal(zonedMinutesOfDay(new Date("2026-01-15T13:00:00Z"),zone),480);
  assert.equal(zonedMinutesOfDay(new Date("2026-06-15T13:00:00Z"),zone),540);
  assert.equal(zonedMinutesOfDay(new Date("2026-06-15T04:00:00Z"),zone),0);
});

test("day keys and week starts use the schedule zone, not host timezone",()=>{
  assert.equal(schedulerDayKey(new Date("2026-06-15T03:30:00Z"),zone),"2026-06-14");
  assert.equal(schedulerDayKey(new Date("2026-06-15T13:00:00Z"),zone),"2026-06-15");
  assert.equal(schedulerDayKey(schedulerWeekStart(day.dayStart,zone),zone),"2026-06-14");
});

test("half-open event intervals allow adjacent appointments",()=>{
  const a=event("a","2026-06-15T13:00:00Z","2026-06-15T14:00:00Z");
  const b=event("b","2026-06-15T14:00:00Z","2026-06-15T15:00:00Z");
  assert.equal(eventsOverlap(a,b),false);
  assert.equal(eventsOverlap(a,event("c","2026-06-15T13:30:00Z","2026-06-15T14:30:00Z")),true);
});

test("lane assignment sizes an overlap cluster consistently",()=>{
  const laid=assignSchedulerLanes([
    event("long","2026-06-15T13:00:00Z","2026-06-15T17:00:00Z"),
    event("early","2026-06-15T13:30:00Z","2026-06-15T14:30:00Z"),
    event("late","2026-06-15T15:30:00Z","2026-06-15T16:30:00Z"),
  ]);
  assert.deepEqual(laid.map(item=>[item.event.id,item.lane,item.laneCount]),[
    ["long",0,2],["early",1,2],["late",1,2],
  ]);
});

test("event geometry uses elapsed duration across a DST jump",()=>{
  const springDay={...day,dayStart:new Date("2026-03-08T05:00:00Z"),startHour:0,endHour:8};
  const springEvent=event("dst","2026-03-08T06:30:00Z","2026-03-08T07:30:00Z");
  assert.equal(zonedMinutesOfDay(springEvent.start,zone),90);
  assert.equal(zonedMinutesOfDay(springEvent.end,zone),210);
  const fallFirst=event("fall-first","2026-11-01T05:30:00Z","2026-11-01T06:00:00Z");
  const fallSecond=event("fall-second","2026-11-01T06:30:00Z","2026-11-01T07:00:00Z");
  assert.equal(zonedMinutesOfDay(fallFirst.start,zone),90);
  assert.equal(zonedMinutesOfDay(fallSecond.start,zone),90);
  const rect=eventRect({event:springEvent,lane:0,laneCount:1},springDay,60);
  assert.equal(rect.top,90);
  assert.equal(rect.height,60);
});

test("move snaps, preserves elapsed duration, clamps to the visible day and can change resource",()=>{
  const source=event("move","2026-06-15T13:00:00Z","2026-06-15T14:00:00Z");
  const moved=proposeScheduleMove(source,17,day,15,"tutor-b");
  assert.equal(moved.resourceId,"tutor-b");
  assert.equal(moved.start.toISOString(),"2026-06-15T13:15:00.000Z");
  assert.equal(moved.end.getTime()-moved.start.getTime(),60*60_000);
  const unaligned=event("unaligned","2026-06-15T13:07:00Z","2026-06-15T14:07:00Z");
  assert.equal(proposeScheduleMove(unaligned,0,day,15,"tutor-b").start.toISOString(),unaligned.start.toISOString());
  const early=proposeScheduleMove(source,-900,day,15);
  assert.equal(zonedMinutesOfDay(early.start,zone),480);
  const late=proposeScheduleMove(source,900,day,15);
  assert.equal(zonedMinutesOfDay(late.start,zone),1140);
});

test("resize changes one edge and preserves the other",()=>{
  const source=event("resize","2026-06-15T13:00:00Z","2026-06-15T14:00:00Z");
  const start=proposeScheduleResize(source,"start",15,day,15,15);
  assert.equal(start.start.toISOString(),"2026-06-15T13:15:00.000Z");
  assert.equal(start.end.toISOString(),source.end.toISOString());
  const end=proposeScheduleResize(source,"end",15,day,15,15);
  assert.equal(end.end.toISOString(),"2026-06-15T14:15:00.000Z");
  assert.equal(end.start.toISOString(),source.start.toISOString());
});


test("DST move resolution preserves the fold and shifts nonexistent spring times forward",()=>{
  const fallDay={...day,dayStart:new Date("2026-11-01T04:00:00Z"),startHour:0,endHour:4};
  const firstFold=event("fall-edt","2026-11-01T05:30:00Z","2026-11-01T06:30:00Z");
  const movedToTwo=proposeScheduleMove(firstFold,30,fallDay,15);
  assert.equal(movedToTwo.start.toISOString(),"2026-11-01T07:00:00.000Z");
  const secondFold=event("fall-est","2026-11-01T06:30:00Z","2026-11-01T07:30:00Z");
  const movedWithinFold=proposeScheduleMove(secondFold,-15,fallDay,15);
  assert.equal(movedWithinFold.start.toISOString(),"2026-11-01T06:15:00.000Z");

  const springDay={...day,dayStart:new Date("2026-03-08T05:00:00Z"),startHour:0,endHour:6};
  const springEvent=event("spring","2026-03-08T06:30:00Z","2026-03-08T07:30:00Z");
  const movedAcrossGap=proposeScheduleMove(springEvent,60,springDay,15);
  assert.equal(movedAcrossGap.start.toISOString(),"2026-03-08T07:30:00.000Z");
  assert.equal(resolveZonedInstant("2026-03-08",150,zone).toISOString(),"2026-03-08T07:30:00.000Z");
});

test("day columns are resources; week columns are seven civil dates",()=>{
  assert.deepEqual(columnsForSchedulerView(day,"day").map(c=>c.id),["tutor-a","tutor-b"]);
  const week=columnsForSchedulerView(day,"week","tutor-a");
  assert.equal(week.length,7);
  assert.equal(week[0].id,"2026-06-14");
  assert.equal(week[1].id,"2026-06-15");
  assert.equal(columnsForSchedulerView({...day,resources:[]},"week").length,0);
});

test("responsive column sizing stretches wide panes and scrolls narrow panes",()=>{
  const narrow=resolveSchedulerColumns(375,3,184,64);
  assert.equal(narrow.columnWidth,184);
  assert.equal(narrow.overflows,true);
  const wide=resolveSchedulerColumns(1200,3,184,64);
  assert.equal(wide.overflows,false);
  assert.ok(wide.columnWidth>184);
});

test("grid height and current-time marker respect configured hours",()=>{
  assert.equal(schedulerGridHeight(day,64),768);
  assert.equal(currentTimeOffset(new Date("2026-06-15T15:00:00Z"),day,60),180);
  assert.equal(currentTimeOffset(new Date("2026-06-15T02:00:00Z"),day,60),null);
});

test("invalid event duration and geometry fail closed",()=>{
  assert.throws(()=>assignSchedulerLanes([event("bad","2026-06-15T14:00:00Z","2026-06-15T13:00:00Z")]),RangeError);
  assert.throws(()=>assignSchedulerLanes([event("duplicate","2026-06-15T13:00:00Z","2026-06-15T14:00:00Z"),event("duplicate","2026-06-15T14:00:00Z","2026-06-15T15:00:00Z")]),RangeError);
  assert.throws(()=>resolveSchedulerColumns(400,0),RangeError);
});

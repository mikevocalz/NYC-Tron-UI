import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {
  addDays,addMonths,checkBounds,civilToday,gridKeyTarget,initialFocus,isCivilDay,monthMatrix,weekdayOf,parseCivil,withinBounds,
} from "../src/components/forms/calendar-month-model.ts";
import {pageNumberFormatter,pageWindow} from "../src/components/data/pagination-model.ts";
import {relativeParts,timestampText} from "../src/components/content/timestamp-model.ts";

// ICU versions differ on the narrow no-break space before AM/PM.
const spaced=text=>text?.replace(/[\u202f\u00a0]/g," ");
const source=path=>readFileSync(new URL(`../src/components/${path}`,import.meta.url),"utf8");

test("civil dates validate leap years and calendar ranges",()=>{
  assert.equal(isCivilDay("2024-02-29"),true);
  assert.equal(isCivilDay("2023-02-29"),false);
  assert.equal(isCivilDay("1900-02-29"),false);
  assert.equal(isCivilDay("2000-02-29"),true);
  for(const bad of ["2026-13-01","2026-00-10","0000-01-01","2026-1-01","2026-04-31",""])assert.equal(isCivilDay(bad),false,bad);
});

test("weekday and day arithmetic never pass through a time zone",()=>{
  assert.equal(weekdayOf(parseCivil("2026-12-03")),4);
  assert.equal(weekdayOf(parseCivil("2000-01-01")),6);
  assert.equal(addDays("2026-03-08",1),"2026-03-09");
  assert.equal(addDays("2026-12-31",1),"2027-01-01");
  assert.equal(addDays("2024-03-01",-1),"2024-02-29");
  assert.equal(addDays("2026-01-01",-366),"2024-12-31");
  assert.throws(()=>addDays("9999-12-31",1),RangeError);
});

test("month steps keep the day where the target month has it",()=>{
  assert.equal(addMonths("2026-01-31",1),"2026-02-28");
  assert.equal(addMonths("2024-01-31",1),"2024-02-29");
  assert.equal(addMonths("2026-03-15",-3),"2025-12-15");
  assert.equal(addMonths("2026-05-10",12),"2027-05-10");
});

test("the month matrix is six full weeks from the chosen first weekday",()=>{
  const sunday=monthMatrix("2026-12-17");
  assert.equal(sunday.length,6);
  assert.ok(sunday.every(week=>week.length===7));
  assert.equal(sunday[0][0].date,"2026-11-29");
  assert.equal(sunday[0][2].date,"2026-12-01");
  assert.equal(sunday[0][2].inMonth,true);
  assert.equal(sunday[0][0].inMonth,false);
  const monday=monthMatrix("2026-12-01",1);
  assert.equal(monday[0][0].date,"2026-11-30");
  assert.equal(monday[0][1].date,"2026-12-01");
});

test("grid keys follow the APG date grid, reading direction and bounds",()=>{
  assert.equal(gridKeyTarget("2026-12-03","ArrowRight"),"2026-12-04");
  assert.equal(gridKeyTarget("2026-12-03","ArrowRight",{rtl:true}),"2026-12-02");
  assert.equal(gridKeyTarget("2026-12-03","ArrowLeft",{rtl:true}),"2026-12-04");
  assert.equal(gridKeyTarget("2026-12-03","ArrowDown"),"2026-12-10");
  assert.equal(gridKeyTarget("2026-12-03","ArrowUp"),"2026-11-26");
  assert.equal(gridKeyTarget("2026-12-03","Home"),"2026-11-29");
  assert.equal(gridKeyTarget("2026-12-03","End"),"2026-12-05");
  assert.equal(gridKeyTarget("2026-12-03","Home",{weekStartsOn:1}),"2026-11-30");
  assert.equal(gridKeyTarget("2026-12-03","PageDown"),"2027-01-03");
  assert.equal(gridKeyTarget("2026-12-03","PageUp",{shift:true}),"2025-12-03");
  assert.equal(gridKeyTarget("2026-12-03","ArrowLeft",{bounds:{min:"2026-12-03"}}),"2026-12-03");
  assert.equal(gridKeyTarget("2026-12-03","PageDown",{bounds:{max:"2026-12-20"}}),"2026-12-20");
  assert.equal(gridKeyTarget("2026-12-03","Tab"),null);
  assert.equal(gridKeyTarget("9999-12-31","ArrowRight"),"9999-12-31");
});

test("bounds and the initial tab stop",()=>{
  assert.throws(()=>checkBounds({min:"2026-12-10",max:"2026-12-01"}),RangeError);
  assert.throws(()=>checkBounds({min:"2026-02-30"}),RangeError);
  assert.doesNotThrow(()=>checkBounds({}));
  assert.equal(withinBounds("2026-12-05",{min:"2026-12-01",max:"2026-12-31"}),true);
  assert.equal(withinBounds("2026-11-30",{min:"2026-12-01"}),false);
  assert.equal(initialFocus(undefined,"2026-12-03",{}),"2026-12-03");
  assert.equal(initialFocus("2026-12-20","2026-12-03",{}),"2026-12-20");
  assert.equal(initialFocus(undefined,"2026-12-03",{min:"2027-01-01"}),"2027-01-01");
  assert.equal(civilToday(new Date(2026,11,3,23,59)),"2026-12-03");
});

test("page window clamps app pages and reports the visible range",()=>{
  assert.deepEqual(pageWindow({page:2,pageSize:50,totalCount:1204}),
    {page:2,pageCount:25,first:51,last:100,totalCount:1204,hasPrevious:true,hasNext:true});
  assert.deepEqual(pageWindow({page:99,pageSize:50,totalCount:1204}),
    {page:25,pageCount:25,first:1201,last:1204,totalCount:1204,hasPrevious:true,hasNext:false});
  assert.deepEqual(pageWindow({page:1,pageSize:10,totalCount:0}),
    {page:1,pageCount:1,first:0,last:0,totalCount:0,hasPrevious:false,hasNext:false});
  assert.equal(pageWindow({page:NaN,pageSize:10,totalCount:30}).page,1);
  assert.throws(()=>pageWindow({page:1,pageSize:0,totalCount:3}),RangeError);
  assert.throws(()=>pageWindow({page:1,pageSize:10,totalCount:-1}),RangeError);
});

test("timestamps are relative to the app clock and keep the absolute time in the name",()=>{
  const now=Date.UTC(2026,11,3,15,0);
  assert.deepEqual(relativeParts(now-2*3600_000,now),{value:-2,unit:"hour"});
  assert.deepEqual(relativeParts(now+3*86400_000,now),{value:3,unit:"day"});
  const absolute=timestampText({at:now-2*3600_000,format:"absolute",now,timeZone:"UTC",dateStyle:"medium",locale:"en-US"});
  assert.equal(spaced(absolute.text),"Dec 3, 2026, 1:00 PM");
  assert.equal(absolute.label,undefined);
  const relative=timestampText({at:now-2*3600_000,format:"relative",now,timeZone:"UTC",dateStyle:"medium",locale:"en-US"});
  assert.equal(relative.text,"2 hours ago");
  assert.equal(spaced(relative.label),"2 hours ago, Dec 3, 2026, 1:00 PM");
  assert.throws(()=>timestampText({at:NaN,format:"absolute",now,dateStyle:"medium"}),RangeError);
});

test("ports compose existing owners and keep Starter provenance",()=>{
  for(const path of ["forms/CalendarMonthGrid.tsx","data/Pagination.tsx","data/FilterBar.tsx","LinkButton.shared.tsx",
    "layout/Collapsible.tsx","content/Timestamp.tsx","content/MaskedValue.tsx"]){
    const body=source(path);
    assert.match(body,/Universal Spatial Starter/,path);
    assert.match(body,/33ede201399ac3d54e78a3f4e39d8cca9489dc69/,path);
    assert.doesNotMatch(body,/@acme\/|tailwind-variants|gsap|solito|#[0-9a-fA-F]{6}\b/,path);
  }
  assert.match(source("data/Pagination.tsx"),/from "\.\.\/Button\.tsx"/);
  assert.match(source("data/Pagination.tsx"),/from "\.\.\/Select\.tsx"/);
  assert.match(source("data/FilterBar.tsx"),/CloseGlyph/);
  assert.match(source("LinkButton.web.tsx"),/from "\.\/html\/semantic\.web\.tsx"/);
  assert.match(source("LinkButton.native.tsx"),/role="link"/);
  assert.match(source("layout/Collapsible.tsx"),/aria-expanded={open}/);
  assert.match(source("forms/CalendarMonthGrid.tsx"),/aria-current={isToday\?"date":undefined}/);
});

test("the semantic table renders real elements on web and table roles on native",()=>{
  const web=source("html/semantic.web.tsx"),native=source("html/semantic.native.tsx");
  for(const tag of ["table","caption","thead","tbody","tr","th","td"])assert.match(web,new RegExp(`render\\("${tag}"`),tag);
  for(const role of ["\"table\"","\"rowgroup\"","role=\"row\"","\"columnheader\"","\"rowheader\"","role=\"cell\""])assert.ok(native.includes(role),role);
  assert.match(native,/typeof children==="string"/);
});

test("counts and accessible timestamps survive missing and partial Intl on Hermes",()=>{
  const saved=globalThis.Intl;
  const now=Date.UTC(2026,11,3,15,0);
  const options={now,timeZone:"Asia/Tokyo",dateStyle:"medium",locale:"en-US"};
  const format=pageNumberFormatter("en-US");
  assert.equal(format(1204),"1,204");
  try{
    globalThis.Intl=undefined;
    assert.equal(pageNumberFormatter()(1204),"1204");
    assert.deepEqual(timestampText({...options,at:now-3600_000,format:"relative"}),{
      text:"1 hour ago",label:"1 hour ago, 2026-12-03 14:00 UTC",
    });
    assert.equal(timestampText({...options,at:now+120_000,format:"both"}).text,"in 2 minutes (2026-12-03 15:02 UTC)");
    assert.equal(timestampText({...options,at:new Date(2026,0,2,3,4),timeZone:undefined,format:"absolute"}).text,"2026-01-02 03:04");
    globalThis.Intl={DateTimeFormat:saved.DateTimeFormat};
    assert.equal(spaced(timestampText({...options,at:now,format:"both"}).text),"now (Dec 4, 2026, 12:00 AM)");
  }finally{
    globalThis.Intl=saved;
  }
});

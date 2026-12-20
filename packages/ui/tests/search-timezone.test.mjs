import {test} from "node:test";
import assert from "node:assert/strict";
import {createSearchDelivery,fallbackTimezones,runtimeTimezones,isIanaTimezone,timezoneChoices} from "../src/components/forms/search-timezone-model.ts";

test("debounce supersedes stale events, clear/sync cancels, submit flushes once",()=>{
  const queued=[],delivered=[];
  const search=createSearchDelivery(q=>delivered.push(q),{start:fn=>(queued.push(fn),queued.length-1),stop:()=>{}});
  search.schedule("a",100);
  search.schedule("atelier",100);
  queued[0]();
  assert.deepEqual(delivered,[]);
  search.flush();
  queued[1]();
  assert.deepEqual(delivered,["atelier"]);
  search.schedule("old",100);
  search.schedule("",0);
  queued[2]();
  assert.deepEqual(delivered,["atelier",""]);
  search.schedule("unmounted",100);
  search.cancel();
  queued[3]();
  assert.deepEqual(delivered,["atelier",""]);
});

test("IANA list validation leaves stable IDs and supports localized labels",()=>{
  const zones=["Europe/London","America/New_York","Europe/Paris","America/New_York","Not/A_Zone","+01:00"];
  const labelFor=zone=>zone==="America/New_York"?"Nueva York":zone;
  assert.equal(isIanaTimezone("US/Eastern"),true);
  assert.equal(isIanaTimezone("Not/A_Zone"),false);
  assert.equal(isIanaTimezone("+01:00"),false);
  assert.deepEqual(timezoneChoices({zones,value:"US/Eastern",query:"nueva",locale:"es",labelFor}),{
    matches:["America/New_York"],
    options:[{value:"US/Eastern",label:"US/Eastern"},{value:"America/New_York",label:"Nueva York"}],
  });
  assert.deepEqual(timezoneChoices({zones,value:"Europe/Paris",query:"no results",labelFor}),{
    matches:[],options:[{value:"Europe/Paris",label:"Europe/Paris"}],
  });
  assert.deepEqual(timezoneChoices({zones,value:"",query:"",labelFor}).matches,
    ["Europe/London","America/New_York","Europe/Paris"]);
});

test("Hermes without Intl keeps the fallback timezones searchable",()=>{
  const saved=globalThis.Intl;
  try{
    globalThis.Intl=undefined;
    const zones=runtimeTimezones();
    assert.deepEqual(zones,fallbackTimezones);
    const choices=timezoneChoices({zones,value:"UTC",query:"new york",labelFor:id=>id});
    assert.deepEqual(choices.matches,["America/New_York"]);
    assert.deepEqual(choices.options.map(option=>option.value),["UTC","America/New_York"]);
    assert.equal(isIanaTimezone("Not/A_Zone"),false);
  }finally{
    globalThis.Intl=saved;
  }
});

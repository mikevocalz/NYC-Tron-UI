import test from "node:test";
import assert from "node:assert/strict";
import {createQtVideoSession} from "../src/qt-video-session.ts";

function fixture(){
  const events=[],seeks=[];
  const player={seek:value=>seeks.push(value)};
  const props={sourceId:"one",uri:"file:///movie.mp4",paused:false,onStatus:e=>events.push(e)};
  return {events,seeks,player,props,session:createQtVideoSession()};
}

test("QtVideo waits for load, coalesces seeks and converts seconds to microseconds",()=>{
  const {session,player,props,events,seeks}=fixture();
  const first={...props,seekToken:"a",seekTimeUs:1250000};
  session.sync(first,player);
  assert.deepEqual(seeks,[]);
  session.load(12.75,player);
  session.sync(first,player);
  session.sync({...props,seekToken:"b",seekTimeUs:2500000},player);
  assert.deepEqual(seeks,[1.25,2.5]);
  session.sought(1.25,1.25);
  session.progress(1.25);
  assert.deepEqual(events.map(e=>e.status),["loading","ready"]);
  session.sought(2.51,2.5);
  assert.deepEqual(events.at(-1),{sourceId:"one",seekToken:"b",positionUs:2510000,
    durationUs:12750000,status:"playing",error:""});
});

test("QtVideo ignores stale events after unmount and progress after end",()=>{
  const {session,player,props,events}=fixture();
  session.sync(props,player);
  session.load(8,player);
  session.progress(4.2);
  session.sync({...props,paused:true},player);
  assert.equal(events.at(-1).positionUs,4200000);
  session.end();
  session.progress(0);
  session.detach();
  session.error("stale");
  assert.deepEqual(events.map(e=>e.status),["loading","ready","playing","paused","ended"]);
});

test("unsupported Android content and Qt errors are terminal for a source",()=>{
  for(const uri of ["content://media/1","https://example.org/file"]){
    const {session,player,props,events}=fixture();
    session.sync({...props,uri},player);
    session.error("decoder");
    session.load(1,player);
    session.progress(1);
    assert.equal(events.at(-1).status,"error");
    assert.equal(events.filter(e=>e.status==="error").length,1);
  }
});

test("paused status acknowledges only the last completed Qt seek",()=>{
  const {session,player,props,events,seeks}=fixture();
  const first={...props,paused:true,seekToken:"a",seekTimeUs:1000000};
  session.sync(first,player);
  session.load(12,player);
  assert.equal(events.at(-1).status,"paused");
  assert.equal(events.at(-1).seekToken,"");
  session.sought(1,1);
  const next={...props,seekToken:"b",seekTimeUs:2000000};
  session.sync(next,player);
  session.sync({...next,paused:true},player);
  session.sought(1,1);
  assert.equal(events.at(-1).seekToken,"a");
  assert.equal(events.at(-1).positionUs,1000000);
  assert.deepEqual(seeks,[1,2]);
  session.sought(2.1,2);
  assert.equal(events.at(-1).seekToken,"b");
  assert.equal(events.at(-1).positionUs,2100000);
});

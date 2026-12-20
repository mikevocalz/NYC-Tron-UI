import {test} from "node:test";
import assert from "node:assert/strict";
import {createDropSession} from "../src/components/files/DropZone.session.ts";

function setup(options={}){
  const log=[], target={};
  let events;
  const props={
    dropSource:{subscribe(node,handlers){
      assert.equal(node,target);
      events=handlers;
      return ()=>log.push("detach");
    }},
    onEnter:()=>log.push("enter"),onExit:()=>log.push("exit"),
    onDrop:({assets})=>log.push(assets),onDocumentError:error=>log.push(error.message),
    ...options,
  };
  const session=createDropSession(()=>props,active=>log.push(active));
  session.attach(target);
  return {events,session,log};
}
const png={uri:"file:///one.png",fileName:"one.png",type:"image/png"};
const url="data:image/png;base64,AQ==";

test("QNX shell enters once, filters before reads and exits on drop",async()=>{
  const reads=[];
  const {events,session,log}=setup({
    accept:".png",allowedMimeTypes:[/^image\//],includeBase64:true,
    readDataURL:async uri=>{reads.push(uri);return url;},
  });
  events.enter();events.enter();
  await events.drop({assets:[png,{...png,fileName:"two.txt"},{...png,type:"audio/ogg"}]});
  events.leave();
  assert.deepEqual(reads,[png.uri]);
  assert.deepEqual(log,[true,"enter",false,"exit",[{...png,base64:url}]]);
  session.dispose();
});

test("QNX picker and shell retain successful reads when one file fails",async()=>{
  const {session,log}=setup({includeBase64:true,readDataURL:async()=>{throw new Error("read failed");}});
  await session.drop({assets:[png,{...png,base64:url}]});
  assert.deepEqual(log,["read failed",[{...png,base64:url}]]);
  session.dispose();
});

test("QNX detach cancels active drags, pending picker reads and late callbacks",async()=>{
  const {promise,resolve}=Promise.withResolvers();
  const {events,session,log}=setup({includeBase64:true,readDataURL:()=>promise});
  const pending=session.drop({assets:[png]});
  events.enter();
  session.dispose();session.dispose();
  events.enter();events.error(new Error("late"));
  resolve(url);
  await pending;
  await events.drop({assets:[png]});
  assert.deepEqual(log,[true,"enter","detach",false,"exit"]);
});

test("QNX strips unrequested data URLs and accepts plain text",async()=>{
  const {events,session,log}=setup();
  const text={type:"text/plain",text:"Hello"};
  await events.drop({assets:[{...png,base64:url},text]});
  assert.deepEqual(log,[[png,text]]);
  session.dispose();
});

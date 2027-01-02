import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpatialSession, reduceSpatialStream, selectSpatialPanel, proposeSpatialCommand, applySpatialCommand, visiblePanelContext } from '../src/spatial-session.ts';
const response = 'root = Root([panel])\npanel = SpatialPanel("profile", "Hero profile", "world", 1.2, 0.8, 2, [Text("intro", "Here is the profile.")])';
const event = (type, sequence, delta, turnId='turn-one') => ({type, sequence, delta, turnId});
function begin(state=createSpatialSession(), turnId='turn-one') {
  return reduceSpatialStream(state,{type:'turn.start',turnId});
}
function complete() {
  let state=begin();
  state=reduceSpatialStream(state,event('ui.delta',1,response));
  return reduceSpatialStream(state,event('turn.finish',2));
}
test('separate dialogue and UI chunks, progressive panels, duplicate and late events',()=>{
  let state=begin();
  state=reduceSpatialStream(state,event('dialogue.delta',1,'I found the profile.'));
  state=reduceSpatialStream(state,event('ui.delta',2,response));
  assert.equal(state.turns[0].dialogue,'I found the profile.');
  assert.equal(visiblePanelContext(state).panels.length,1);
  assert.equal(reduceSpatialStream(state,event('ui.delta',2,'corrupt')),state);
  state=reduceSpatialStream(state,event('turn.finish',3));
  assert.equal(state.turns[0].phase,'complete');
  assert.equal(reduceSpatialStream(state,event('ui.delta',4,'late')),state);
});
test('cancel, missing sequence and invalid final program fail closed',()=>{
  let state=begin();
  state=reduceSpatialStream(state,event('ui.delta',1,response));
  state=reduceSpatialStream(state,event('turn.cancel',2));
  assert.equal(state.turns[0].response,'');
  assert.equal(visiblePanelContext(state).panels.length,0);
  state=reduceSpatialStream(begin(),event('ui.delta',2,response));
  assert.equal(state.turns[0].phase,'error');
  state=reduceSpatialStream(begin(),event('ui.delta',1,'not an OpenUI program'));
  state=reduceSpatialStream(state,event('turn.finish',2));
  assert.equal(state.turns[0].phase,'error');
});
test('focus, pin and dismiss are host actions; old chunks cannot reopen panels',()=>{
  let state=complete();
  const ref={turnId:'turn-one',panelId:'profile'};
  assert.equal(proposeSpatialCommand(state,'pin'),null);
  state=selectSpatialPanel(state,ref);
  const pin=proposeSpatialCommand(state,'pin');
  assert.deepEqual(pin,{operation:'pin',target:ref});
  state=applySpatialCommand(state,pin);
  assert.deepEqual(state.turns[0].pinned,['profile']);
  state=applySpatialCommand(state,proposeSpatialCommand(state,'close'));
  assert.equal(state.selected,null);
  assert.equal(visiblePanelContext(state).panels.length,0);
  assert.equal(proposeSpatialCommand(state,'resize',ref),null);
});
test('retains earlier complete responses for follow-up and bounds session memory',()=>{
  let state=complete();
  for(let i=0;i<8;i++) {
    const id='next-'+i;
    state=begin(state,id);
    state=reduceSpatialStream(state,event('ui.delta',1,response,id));
    state=reduceSpatialStream(state,event('turn.finish',2,undefined,id));
  }
  assert.equal(state.turns.length,8);
  assert.equal(visiblePanelContext(state).panels.length,8);
  assert.equal(state.turns.some(t=>t.id==='turn-one'),false);
});

test('dialogue-only turns finish without inventing UI; local abort defeats late events', async()=>{
  const {cancelSpatialTurn}=await import('../src/spatial-session.ts');
  let state=begin();
  state=reduceSpatialStream(state,event('dialogue.delta',1,'Hello.'));
  state=reduceSpatialStream(state,event('turn.finish',2));
  assert.equal(state.turns[0].phase,'complete');
  assert.deepEqual(visiblePanelContext(state).panels,[]);
  state=cancelSpatialTurn(begin(),'turn-one');
  assert.equal(reduceSpatialStream(state,event('ui.delta',1,response)),state);
});
test('pinned content can be unpinned and capacity is observable', async()=>{
  const {canStartSpatialTurn,setSpatialPanelPinned}=await import('../src/spatial-session.ts');
  let state=createSpatialSession();
  for(let i=0;i<8;i++) {
    const id='pinned-'+i;
    state=begin(state,id);
    state=reduceSpatialStream(state,event('ui.delta',1,response,id));
    state=reduceSpatialStream(state,event('turn.finish',2,undefined,id));
    state=setSpatialPanelPinned(state,{turnId:id,panelId:'profile'},true);
  }
  assert.equal(canStartSpatialTurn(state),false);
  assert.equal(begin(state,'overflow'),state);
  state=setSpatialPanelPinned(state,{turnId:'pinned-0',panelId:'profile'},false);
  assert.equal(canStartSpatialTurn(state),true);
  assert.equal(begin(state,'new-turn').turns.some(t=>t.id==='pinned-0'),false);
});

test('external target allowlist only captures visible host-approved panels',()=>{
  let state=complete();
  state=reduceSpatialStream(state,{type:'turn.start',turnId:'second',allowedTargetPanelIds:['profile','missing']});
  assert.deepEqual(state.turns[1].allowedTargetPanelIds,['profile']);
  const program='root = Root([p])\np = SpatialPanel("controls","Controls","world",1.2,0.8,2,[SpatialAction("pin","Pin profile","pin-profile","profile","pin")])';
  state=reduceSpatialStream(state,event('ui.delta',1,program,'second'));
  state=reduceSpatialStream(state,event('turn.finish',2,undefined,'second'));
  assert.equal(state.turns[1].phase,'complete');
  assert.equal(visiblePanelContext(state).panels.length,2);
});

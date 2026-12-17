import test from 'node:test'
import assert from 'node:assert/strict'
import {bridgeReady,subscribe,mount,listen,nextToken} from '../src/winBridge.ts'

test('WinUI launch switches renderer and forwards the actual view and props',()=>{
  assert.equal(bridgeReady(),false)
  assert.throws(()=>mount({},{}),/not launched/)
  let events = 0
  const stop = subscribe(()=>events++)
  const view = {}
  const payload = {token:nextToken(),kind:'toolbar',items:[]}
  globalThis.__tronMount = (node,props)=>{
    assert.equal(node,view)
    assert.equal(props,payload)
  }
  globalThis.__tronReady()
  assert.ok(bridgeReady())
  mount(view,payload)
  stop()
  globalThis.__tronReady()
  assert.equal(events,1)
  delete globalThis.__tronMount
})
test('commands are scoped to a mounted root and late callbacks are ignored',()=>{
  const a = nextToken(), b = nextToken(), events = []
  const old = listen(a,()=>assert.fail('stale callback'))
  const remove = listen(a,(id,context)=>events.push([id,context]))
  old()
  globalThis.__tronDispatch(b,'ignored',false)
  globalThis.__tronDispatch(a,'delete',true)
  remove()
  globalThis.__tronDispatch(a,'late',false)
  assert.deepEqual(events,[['delete',true]])
})

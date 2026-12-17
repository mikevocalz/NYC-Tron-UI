import test from 'node:test'
import assert from 'node:assert/strict'
import {bindKeys,dispatcher,gridItems} from '../src/model.ts'
import {records} from '../lab/data.ts'
import {ListDataSource} from './source.mjs'

const items = [{id:'open',label:'Open',shortcut:'CmdOrCtrl+O'},
  {id:'save',label:'Save',disabled:true,shortcut:'CmdOrCtrl+S'}]
test('selection is requested, never committed by the adapter',()=>{
  const received = []
  const props = {items,onSelect:id => received.push(id),selectedId:'save'}
  const select = dispatcher(props)
  for (const id of ['save','missing','open']) select(id)
  assert.deepEqual(received,['open'])
  assert.equal(props.selectedId,'save')
  assert.throws(()=>dispatcher({...props,items:[...items,items[0]]}),/duplicate/)
})
for (const platform of ['macos','windows']) test(platform+' binds only enabled commands, disposes once',()=>{
  const active = []
  const host = {addOnKeyPressedListener(key,mods,run){
    active.push({key,mods,run})
    return {remove(){assert.ok(active.pop())}}
  }}
  let id
  const dispose = bindKeys(host,platform,{items,onSelect:value=>id=value})
  assert.equal(active.length,1)
  assert.deepEqual(active[0].mods,[platform==='macos'?'command':'control'])
  active[0].run()
  assert.equal(id,'open')
  dispose()
  dispose()
  assert.equal(active.length,0)
  assert.throws(()=>bindKeys(host,platform,{items:[...items,{...items[0],id:'other'}],onSelect(){}}),/duplicate/)
  assert.equal(active.length,0)
})
test('rejects inconsistent cells and IDs',()=>{
  assert.throws(()=>gridItems(records(2),3),/cell count/)
  assert.throws(()=>gridItems([...records(1),...records(1)],2),/duplicate/)
})
test('real NitroUI source keeps stable keys through a 100,000-row filter and restore',()=>{
  const rows = records(100000)
  const source = new ListDataSource({isContentEqualByType:{row:(a,b)=>a.data===b.data}})
  source.replaceData(gridItems(rows,2))
  const end = source.getItem(99998)
  source.replaceData(gridItems(rows.filter(row=>row.cells[1]==='Active'),2))
  assert.equal(source.itemCount,50000)
  assert.equal(source.getItem(49999).data,end.data)
  source.replaceData(gridItems(rows,2))
  assert.equal(source.getItem(99998).key,end.key)
  source.release()
  assert.equal(source.itemCount,0)
})

test('renderer rejects duplicate IDs atomically without a second index',async()=>{
  const {prepareListRows} = await import('../src/model.ts')
  const source = new ListDataSource()
  const rows = records(2)
  source.replaceData(prepareListRows(rows,2))
  assert.throws(()=>source.replaceData(prepareListRows([rows[0],rows[0]],2)),/duplicate/i)
  assert.equal(source.getItem(1).data,rows[1])
  assert.throws(()=>prepareListRows([{id:' ',cells:['','']}],2),/Missing/)
  source.release()
})

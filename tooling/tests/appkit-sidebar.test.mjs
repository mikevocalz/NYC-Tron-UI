import test from 'node:test'
import assert from 'node:assert/strict'
import {dispatcher} from '../../packages/nitro-ui/hosts/desktop/src/model.ts'

test('desktop source lists ignore removed and disabled selection IDs', () => {
  const events = []
  const select = dispatcher({
    items: [{id:'files',label:'Files'}, {id:'locked',label:'Locked',disabled:true}],
    onSelect:id=>events.push(id)
  })
  for (const id of ['removed','locked','files']) select(id)
  assert.deepEqual(events,['files'])
})

test('desktop source lists require a unique, nonempty selection ID', () => {
  const row = {id:'shared',label:'Shared'}
  for (const items of [[row,row],[{...row,id:' '}]]) {
    assert.throws(()=>dispatcher({items,onSelect(){}}),/Missing or duplicate ID/)
  }
})

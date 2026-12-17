import test from 'node:test'
import assert from 'node:assert/strict'
import {featureRows,filterRows} from '../src/features.ts'
import {records} from '../lab/data.ts'

test('every desktop feature has two explicit platform implementations',()=>{
  assert.equal(new Set(featureRows.map(r=>r.id)).size,12)
  for (const row of featureRows) {
    assert.equal(row.cells.length,3)
    assert.ok(row.cells.every(s=>s.trim()))
  }
  assert.equal(filterRows(featureRows,' commandBAR ',false)[0].id,'WindowToolbar')
})
test('search preserves identity and combines with active status',()=>{
  const all = records(20)
  assert.equal(filterRows(all,' ',false),all)
  assert.equal(filterRows(all,'archived',true).length,0)
  assert.equal(filterRows(all,'record 13',true)[0],all[12])
  assert.equal(filterRows(all,'archived',false).length,10)
})

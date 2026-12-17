import test from 'node:test'
import assert from 'node:assert/strict'
import { benchmark, summarize } from './bench.mjs'

test('nearest ranks use numeric order while retaining original trial order', () => {
  const samples = Array.from({length:20}, (_,i) => 20-i)
  const report = summarize(samples)
  assert.equal(report.p50,10)
  assert.equal(report.p95,19)
  assert.equal(report.samples[0],20)
})

test('both adapters process the same workload and exclude warmups', () => {
  const { results } = benchmark({ count: 100, pairs: 4, warmups: 2 })
  assert.deepEqual(results.map(row => [row.step,row.rows]), [['load',100],['filter',50],['restore',100]])
  for (const {nitro,tron} of results) {
    for (const sample of [nitro,tron]) {
      assert.equal(sample.samples.length,4)
      assert.ok(sample.p95 >= sample.p50 && sample.p50 >= 0)
    }
  }
})

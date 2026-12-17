import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { performance } from 'node:perf_hooks'
import { ListDataSource } from './source.mjs'
import { prepareListRows } from '../src/model.ts'
import { records } from '../lab/data.ts'

const adapters = {
  nitro: rows => rows.map(data => ({ key: data.id, type: 'row', data })),
  tron: rows => prepareListRows(rows, 2),
}
const steps = ['load', 'filter', 'restore']

// Nearest rank, including the full sample sequence so CI users can inspect outliers.
export function summarize(samples) {
  const sorted = [...samples].sort((a,b) => a-b)
  const rank = p => sorted[Math.ceil(sorted.length * p) - 1]
  return { p50: rank(0.50), p95: rank(0.95), samples }
}

function trial(rows, adapt) {
  const source = new ListDataSource({ isContentEqualByType: { row: (a,b) => a.data === b.data } })
  const times = {}
  try {
    for (const step of steps) {
      const start = performance.now()
      const visible = step === 'filter' ? rows.filter(row => row.cells[1] === 'Active') : rows
      source.replaceData(adapt(visible))
      times[step] = Number((performance.now() - start).toFixed(3))

      // Verify the same rows, keys and order outside the timed section.
      const stride = step === 'filter' ? 2 : 1
      assert.equal(source.itemCount, rows.length / stride)
      for (let index = 0; index < source.itemCount; index++) {
        const item = source.getItem(index)
        const expected = rows[index * stride]
        assert.equal(item.key, expected.id)
        assert.equal(item.data, expected)
      }
    }
    return times
  } finally {
    source.release()
  }
}

export function benchmark({ count = 100_000, pairs = 20, warmups = 2 } = {}) {
  const rows = records(count)
  const trials = { nitro: [], tron: [] }
  for (let pair = -warmups; pair < pairs; pair++) {
    const order = pair % 2 === 0 ? ['nitro','tron'] : ['tron','nitro']
    for (const name of order) {
      const sample = trial(rows, adapters[name])
      if (pair >= 0) trials[name].push(sample)
    }
  }
  const renderer = JSON.parse(readFileSync(new URL('../node_modules/nitro-ui-renderer/package.json', import.meta.url), 'utf8'))
  return {
    scope: 'JavaScript filtering, row preparation and ListDataSource.replaceData only. Excludes rendering and fixture creation.',
    environment: { renderer: renderer.version, node: process.version, platform: process.platform, arch: process.arch, cpu: cpus()[0]?.model },
    units: 'milliseconds',
    method: 'Nearest rank. Alternating paired trials with a fresh source for each adapter.',
    pairs, warmups,
    results: steps.map(step => ({
      step, rows: step === 'filter' ? count / 2 : count,
      nitro: summarize(trials.nitro.map(sample => sample[step])),
      tron: summarize(trials.tron.map(sample => sample[step])),
    })),
  }
}

if (import.meta.main) console.log(JSON.stringify(benchmark(), null, 2))

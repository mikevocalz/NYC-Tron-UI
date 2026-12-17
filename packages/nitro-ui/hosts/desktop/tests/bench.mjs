import {performance} from 'node:perf_hooks'
import {ListDataSource} from './source.mjs'
import {gridItems} from '../src/model.ts'
import {records} from '../lab/data.ts'
const rows = records(100000)
const source = new ListDataSource({isContentEqualByType:{row:(a,b)=>a.data===b.data}})
for (const step of ['load','filter','restore']) {
  const start = performance.now()
  source.replaceData(gridItems(step==='filter'?rows.filter(row=>row.cells[1]==='Active'):rows,2))
  console.log({step, count:source.itemCount, jsMilliseconds:Math.round(performance.now()-start)})
}
source.release()

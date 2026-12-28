import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {targets} from './coverage.mjs';

const {TRON_RESULTS:out,GITHUB_REPOSITORY:repo,GITHUB_SHA:revision}=process.env;
assert.equal(repo,'mikevocalz/NYC-Tron-UI');
mkdirSync(out);
const gh=(...args)=>execFileSync('gh',args,{encoding:'utf8'});
const runs=JSON.parse(gh('api','--paginate','--slurp',
  'repos/'+repo+'/actions/runs?branch=main&head_sha='+revision+'&per_page=100'))
  .flatMap(page=>page.workflow_runs)
  .filter(r=>r.head_repository?.full_name===repo && r.head_sha===revision &&
    r.head_branch==='main' && ['push','workflow_dispatch'].includes(r.event))
  .sort((a,b)=>b.id-a.id);
for(const target of Object.keys(targets)){
  const browser=['chromium','webkit','firefox'].includes(target);
  const mobile=['ios','ipados','android','android-tablet','foldable'].includes(target);
  const workflow=browser?'browser-matrix':mobile?'device-cloud':'hardware-lab';
  const run=runs.find(r=>r.path==='.github/workflows/'+workflow+'.yml' &&
    (browser || r.display_title==='Device '+target));
  if(!run) continue;
  if(run.conclusion!=='success'){
    writeFileSync(join(out,target+'.json'),JSON.stringify({
      revision,unavailable:true,runUrl:run.html_url,reason:run.conclusion??run.status
    }));
    continue;
  }
  const dir=mkdtempSync(join(tmpdir(),'tron-'));
  gh('run','download',String(run.id),'--name','tron-verification-'+target,'--dir',dir);
  const file=target+'.json';
  const packet=JSON.parse(readFileSync(join(dir,file),'utf8'));
  assert.equal(packet.revision,revision);
  for(const row of packet.results) assert.equal(row.runUrl,run.html_url);
  writeFileSync(join(out,file),JSON.stringify(packet));
}

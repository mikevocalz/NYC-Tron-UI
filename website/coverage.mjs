import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

export const targets = {
  chromium:'Chromium', firefox:'Firefox', webkit:'WebKit',
  ios:'iPhone', ipados:'iPad', android:'Android phone', 'android-tablet':'Android tablet',
  foldable:'Foldable', windows:'Windows', macos:'macOS', linux:'Linux',
  qnx:'QNX', marathon:'Marathon R1', visionos:'visionOS', quest:'Quest', pico:'PICO'
};
export const checks = ['render','interaction','visual','accessibility','performance','adaptive','input'];
const githubRun = /^https:\/\/github\.com\/mikevocalz\/NYC-Tron-UI\/actions\/runs\/\d+$/;

export function summarize(inventory, audit, revision, packets) {
  const rows = Object.fromEntries(inventory.components.map(c=>[c.id, {
    results:[], open:[], desktop:{macos:c.platforms.macos.status,windows:c.platforms.windows.status}
  }]));
  for (const entry of audit.components) {
    rows[entry.id].open = Object.keys(entry.checks).filter(k=>entry.checks[k].status==='open');
  }
  if (new Set(audit.components.map(c=>c.id)).size !== inventory.components.length)
    throw Error('Audit and component inventory disagree');
  const unavailable = {};
  const seen = new Set();
  for (const {file, packet} of packets) {
    if (packet.unavailable===true) {
      const target=file.slice(0,-5);
      if (!Object.hasOwn(targets,target) || file!==target+'.json' || revision!==packet.revision ||
          !githubRun.test(packet.runUrl) || typeof packet.reason!=='string' || packet.results)
        throw Error('Invalid workflow status');
      unavailable[target]={reason:packet.reason,runUrl:packet.runUrl};
      continue;
    }
    if (!/^[a-f0-9]{40}$/.test(revision) || packet.revision!==revision ||
        !Array.isArray(packet.results) || !packet.results.length) throw Error('Missing or stale results in '+file);
    for (const {id,target,check,device,runUrl,status='passed'} of packet.results) {
      const key = JSON.stringify([id,target,check]);
      if (!Object.hasOwn(rows,id) || !Object.hasOwn(targets,target) || file!==target+'.json' ||
          !checks.includes(check) || !['passed','failed'].includes(status) ||
          typeof device!=='string' || !device.trim() || typeof runUrl!=='string' ||
          !githubRun.test(runUrl) || seen.has(key)) throw Error('Invalid or duplicate result '+key);
      seen.add(key);
      rows[id].results.push({target,check,device,runUrl,status});
    }
  }
  const counts={};
  for (const target of Object.keys(targets)) {
    counts[target]=Object.values(rows).filter(row=>row.results.some(r=>r.target===target)).length;
  }
  for (const row of Object.values(rows)) {
    row.label = row.results.some(r=>r.status==='failed') ? 'Regression' :
      !row.results.length ? 'Unverified' :
      row.results.length===checks.length*Object.keys(targets).length && !row.open.length ?
        'Fully tested' : 'Partially tested';
  }
  return {revision,targets,checks,counts,rows,unavailable};
}

export function coverage(root) {
  const read = path=>JSON.parse(readFileSync(resolve(root,path),'utf8'));
  const dir=process.env.TRON_RESULTS && resolve(root,process.env.TRON_RESULTS);
  const packets=dir ? readdirSync(dir).sort().map(file=>({file,packet:read(join(dir,file))})) : [];
  let revision;
  try { revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); }
  catch { revision='unversioned'; }
  const summary=summarize(read('docs/library/components.json'),read('docs/library/completeness.json'),revision,packets);
  const history=read('internal/library-evidence/evidence.json').historicalRuns.map(({execution,surface,sourceCommit,jobUrl})=>
    ({execution,surface,sourceCommit,jobUrl}));
  return {...summary,history,desktop:read('docs/desktop-support.json').evidence};
}

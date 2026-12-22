// One release-specific proof; the live API signature checker remains unchanged.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { isMainModule } from './library-components.mjs';
const packages=['@nyc-tron/core','@nyc-tron/windows-fluent'];
const history='internal/completion/reports/standalone-v1-2026-11-23-desktop-provenance';
// The published proof names the folder where the records sat at rc.3.
const recordedHistory='docs/completion/reports/standalone-v1-2026-11-23-desktop-provenance';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const publishedRc3={
 tag:'v1.0.0-rc.3',
 revision:'f91bd072eb5385efdd720b36097249778141cc95',
 snapshots:{
  windows:'bc2b17af08ce181012e79b0941b9ba2e767585721c68ece1d4d5f3b1eaa2c8c3',
  macos:'b3fa3e331b2650dcf85c15d638971b1742edd1d152f8f0b03dd6fe93d2ff5cb5'
 }
};
function readPublishedRc3(root,lane){
 const bytes=readFileSync(resolve(root,history+'/api-signatures-'+lane+'-rc3.json'));
 if(sha(bytes)!==publishedRc3.snapshots[lane])
  throw Error('Frozen '+lane+' snapshot differs from '+publishedRc3.tag+' at '+publishedRc3.revision);
 return bytes;
}
export function reverseInternalReleaseIdentity(candidate){
 const mapIdentity=id=>{for(const name of packages){const from=name+'@1.0.0-rc.3/';if(id.startsWith(from))return name+'@1.0.0-rc.2/'+id.slice(from.length);}return id;};
 const reversed=structuredClone(candidate);
 // Only graph identity locations may change. Signatures and export conditions
 // remain completely untouched, including any public string literal types.
 for(const paths of Object.values(reversed.packages??{}))for(const variants of Object.values(paths))for(const variant of variants)for(const [symbol,ids]of Object.entries(variant.symbols))variant.symbols[symbol]=ids.map(mapIdentity);
 for(const record of Object.values(reversed.declarations??{}))record.references=record.references.map(mapIdentity);
 const external={};
 for(const [id,record]of Object.entries(reversed.externalTypes??{})){
  const mapped=mapIdentity(id);
  if(Object.hasOwn(external,mapped))throw Error('Release identity key collision: '+mapped);
  if(packages.includes(record.package)&&record.version==='1.0.0-rc.3')record.version='1.0.0-rc.2';
  external[mapped]=record;
 }
 reversed.externalTypes=external;
 return reversed;
}
export function proveIdentityOnly(beforeBytes,candidateBytes){
 const reversed=Buffer.from(JSON.stringify(reverseInternalReleaseIdentity(JSON.parse(candidateBytes)),null,2)+'\n');
 if(!Buffer.from(beforeBytes).equals(reversed))throw Error('Not solely the reviewed internal release identity change: full original bytes differ');
 return {originalSha256:sha(beforeBytes),candidateSha256:sha(candidateBytes),reversedSha256:sha(reversed),originalBytes:beforeBytes.length,candidateBytes:candidateBytes.length,exactOriginalByteEquality:true};
}
export function collectProof(root=process.cwd()){
 return {
  schemaVersion:1,kind:'desktop-release-provenance',from:'1.0.0-rc.2',to:'1.0.0-rc.3',
  allowedInternalPackages:packages,checker:'tooling/api-signatures.mjs (unchanged; no normalization)',
  snapshots:Object.keys(publishedRc3.snapshots).map(lane=>{
   const file='/api-signatures-'+lane+'-rc2.json';
   // Keep the recorded paths as they appeared in the published tree.
   const original=recordedHistory+file;
   const candidate='docs/api-signatures-'+lane+'.json';
   return {lane,original,candidate,...proveIdentityOnly(readFileSync(resolve(root,history+file)),readPublishedRc3(root,lane))};
  })
 };
}
if(isMainModule(import.meta.url)){
 const proof=collectProof();
 if(process.argv[2]==='--write')writeFileSync(history+'/proof.json',JSON.stringify(proof,null,2)+'\n');
 else if(process.argv.length>2)throw Error('Usage: node tooling/desktop-provenance.mjs [--write]');
 console.log(JSON.stringify(proof,null,2));
}

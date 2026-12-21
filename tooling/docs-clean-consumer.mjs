// Executes the installation guide in a fresh directory; never rewrites an app.
// With --packs <dir>, the guide's archives come from that directory (same file
// names, for example the release job's packed candidate) instead of the
// published release, so the guide can be checked before its release exists.
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { documentedExample, guides, publishedVersion } from '../website/guides.mjs';
import { isMainModule } from './library-components.mjs';
export function prepareCleanDocsConsumer(output,{packs}={}){
 const target=resolve(output);if(existsSync(target))throw new Error('Clean docs consumer output already exists; choose a new directory.');
 const run=(command,args,cwd)=>{console.log('$ '+command+' '+args.join(' '));const result=spawnSync(command,args,{cwd,stdio:'inherit',env:{...process.env,CI:'1',EXPO_NO_TELEMETRY:'1'}});if(result.status!==0)throw new Error('Docs consumer command failed with exit '+result.status);};
 run('npx',['--yes','create-expo-app@5.0.0',target,'--template','blank-typescript@59.0.5','--yes'],dirname(target));
 const install=guides.find(g=>g.slug==='installation').sections.find(s=>s.title==='Install the release').code;
 const urls=install.match(/https:\/\/[^\s\\]+\.tgz/g);if(urls?.length!==2)throw new Error('Installation guide must supply the exact two release URLs.');
 const archives=packs?urls.map(url=>{const file=join(resolve(packs),basename(url));if(!existsSync(file))throw new Error('Missing packed archive for the guide: '+file);return file;}):urls;
 run('npm',['install','--allow-remote=all',...archives],target);
 writeFileSync(join(target,'App.tsx'),documentedExample);
 run('npx',['expo','install','react-native-web','react-dom'],target);
 run('npx',['expo','export','--platform','web','--output-dir','docs-web'],target);
 const manifest=JSON.parse(readFileSync(join(target,'package.json'),'utf8'));
 const proof={schemaVersion:1,kind:'docs-clean-consumer',status:'built',source:'website/guides.mjs',release:publishedVersion,archives:packs?'packed candidate':'published release',commands:'create app; exact documented npm install; copy exact App.tsx; Expo-compatible web peers; export web',installed:{core:manifest.dependencies['@nyc-tron/core'],ui:manifest.dependencies['@nyc-tron/ui']},example:documentedExample};
 writeFileSync(join(target,'docs-consumer-proof.json'),JSON.stringify(proof,null,2)+'\n');return target;
}
if(isMainModule(import.meta.url)){const args=process.argv.slice(2);const usage='Usage: docs-clean-consumer.mjs --output <new-directory> [--packs <archive-directory>]';if(![2,4].includes(args.length)||args[0]!=='--output'||(args.length===4&&args[2]!=='--packs'))throw new Error(usage);prepareCleanDocsConsumer(args[1],{packs:args[3]});}

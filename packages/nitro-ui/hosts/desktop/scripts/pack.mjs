import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const out = resolve(process.argv[2] ?? 'release-packs')
mkdirSync(out,{recursive:true})
const cwd = fileURLToPath(new URL('../',import.meta.url))
const args = ['pack','--silent','--json','--ignore-scripts','--pack-destination',out]
const result = process.env.npm_execpath
  ? execFileSync(process.execPath,[process.env.npm_execpath,...args],{cwd,encoding:'utf8'})
  : execFileSync('npm',args,{cwd,encoding:'utf8'})
const packed = JSON.parse(result)
const manifest = JSON.parse(readFileSync(join(cwd,'package.json'),'utf8'))
// npm 12 indexes packs by package name. Older versions returned an array.
const {filename,files} = Array.isArray(packed) ? packed[0] : packed[manifest.name]
if (files.some(({path}) => /(^|\/)(\.build|obj|bin)\//.test(path))) throw new Error('Desktop archive contains build intermediates')
for (const path of Object.values(manifest.exports).flatMap(entry=>Object.values(entry))) {
  if (!files.some(f=>f.path===path.slice(2))) throw new Error('Missing export '+path)
}
const hash = createHash('sha256').update(readFileSync(join(out,filename))).digest('hex')
writeFileSync(join(out,'SHA256SUMS'),hash+'  '+filename+'\n')
console.log(filename)

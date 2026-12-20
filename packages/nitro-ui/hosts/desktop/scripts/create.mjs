import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync,existsSync,statSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {checkRuntime,dependencies} from './runtime.mjs'

const [target,destination,archive] = process.argv.slice(2)
if (!destination) throw new Error('Usage: node scripts/create.mjs macos|windows NEW_DIRECTORY [ARCHIVE_OR_PACK_DIRECTORY]')
const pins = dependencies(target)
const app = resolve(destination)
const source = fileURLToPath(new URL('../',import.meta.url))
if (existsSync(app)) throw new Error('Choose a new directory. Refusing to overwrite '+app)
mkdirSync(app,{recursive:true})
const run = (...args)=>execFileSync('bun',args,{cwd:app,stdio:'inherit'})
function resolveArchive(input) {
  const path = resolve(input)
  if (!statSync(path).isDirectory()) return path
  const {version} = JSON.parse(readFileSync(join(source,'package.json'),'utf8'))
  return join(path,'nyc-tron-desktop-'+version+'.tgz')
}
const file = archive ? resolveArchive(archive) : join(app,execFileSync(process.execPath,[join(source,'scripts/pack.mjs'),app],{encoding:'utf8',cwd:source}).trim())
const tarball = 'tron-desktop.tgz'
const bytes = readFileSync(file)
const digest = createHash('sha256').update(bytes).digest('hex')
if (readFileSync(join(dirname(file),'SHA256SUMS'),'utf8').trim() !== digest+'  '+basename(file)) {
  throw new Error('Desktop archive checksum mismatch')
}
writeFileSync(join(app,tarball),bytes)
writeFileSync(join(app,'package.json'),JSON.stringify({
  name:'tronlab',private:true,type:'module',
  overrides:{'nitro-core':pins['nitro-core'],nitrogen:pins['nitro-core']},
  dependencies:{...pins,'@nyc-tron/desktop':'file:./'+tarball},
  scripts:{'verify:runtime':'node node_modules/@nyc-tron/desktop/scripts/runtime.mjs '+target}
},null,2)+'\n')
run('install','--linker','hoisted')
// The desktop preview owns this compatibility patch. Keep the CLI's exact
// package checks and fail if the host changes its version contract.
const host = 'nitro-ui-'+target
const spec = host+'@'+pins[host]
const versions = join(app,'node_modules',host,'src/shared/versions.ts')
const original = readFileSync(versions,'utf8')
const pin = "export const SUPPORTED_NITRO_CORE_VERSION = '1.0.0-alpha.nightly.137.gd4793c40b8b8'"
if (pins[host] !== '0.0.10' || original.split(pin).length !== 2) {
  throw new Error('Review the desktop preview Nitro pin for '+spec)
}
run('patch',spec)
writeFileSync(versions,original.replace(pin,`export const SUPPORTED_NITRO_CORE_VERSION = '${pins['nitro-core']}'`))
run('patch','--commit',spec)
if (!readFileSync(versions,'utf8').includes(`export const SUPPORTED_NITRO_CORE_VERSION = '${pins['nitro-core']}'`)) {
  throw new Error('Desktop CLI patch did not persist for '+spec)
}
const pkg = join(app,'node_modules/@nyc-tron/desktop')
if (target==='macos') {
  execFileSync(process.execPath,[join(pkg,'macos/install-selection.mjs')],{cwd:app,stdio:'inherit'})
}
const proof = {...checkRuntime(app,target),sha256:digest}
writeFileSync(join(app,'runtime.json'),JSON.stringify(proof,null,2)+'\n')
console.log(proof)
mkdirSync(join(app,'src'),{recursive:true})
const entry = readFileSync(join(pkg,'lab',target+'-entry.tsx'),'utf8')
  .replace('./index.tsx','@nyc-tron/desktop/lab')
  .replace('../src/'+target+'.tsx','@nyc-tron/desktop/'+target)
writeFileSync(join(app,'src/index.tsx'),entry)
if (target==='macos') {
  run('x','nitro-ui-macos','init','--name','TronLab','--bundle-id','com.nyctron.desktop.lab')
} else {
  run('x','nitro-ui-windows','init')
  mkdirSync(join(app,'windows/native'),{recursive:true})
  copyFileSync(join(pkg,'windows/native/TronDesktop.cpp'),join(app,'windows/native/TronDesktop.cpp'))
}

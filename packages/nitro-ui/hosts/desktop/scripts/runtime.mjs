import {existsSync, readFileSync, readdirSync, realpathSync} from 'node:fs'
import {join} from 'node:path'

const core = '1.0.0-alpha.nightly.137.gd4793c40b8b8'
const ui = '0.6.1'
const host = '0.0.10'

export function dependencies(target) {
  if (!['macos','windows'].includes(target)) throw new Error('Choose macos or windows')
  return {
    'nitro-core':core, 'nitro-ui-runtime':ui, 'nitro-ui-renderer':ui,
    'nitro-ui-navigation':ui, react:'19.3.0', ['nitro-ui-'+target]:host,
    ...(target==='macos'?{'nitro-ui-desktop':host}:{})
  }
}

export function checkRuntime(root,target) {
  const expected = {...dependencies(target),nitrogen:core,'nitro-ui-core':ui,'nitro-hermes':ui}
  const visited = new Set()
  const resolved = new Map()
  function scan(directory) {
    if (!existsSync(directory)) return
    for (const entry of readdirSync(directory,{withFileTypes:true})) {
      if (entry.name.startsWith('.') || !(entry.isDirectory() || entry.isSymbolicLink())) continue
      const path = join(directory,entry.name)
      const physical = realpathSync(path)
      if (visited.has(physical)) continue
      visited.add(physical)
      if (entry.name.startsWith('@')) {scan(path); continue}
      const file = join(physical,'package.json')
      if (!existsSync(file)) continue
      const {name,version} = JSON.parse(readFileSync(file,'utf8'))
      if (/^(@legendapp\/spark($|-)|@nyc-tron\/macos-appkit$|react-native($|-nitro-modules$|-macos$|-windows$)|expo$)/.test(name)) {
        throw new Error('Incompatible desktop dependency '+name+' at '+path)
      }
      if (Object.hasOwn(expected,name)) {
        if (resolved.has(name)) throw new Error('Duplicate '+name+' at '+path)
        if (version!==expected[name]) throw new Error(name+' expected '+expected[name]+', received '+version)
        resolved.set(name,version)
      }
      scan(join(physical,'node_modules'))
    }
  }
  scan(join(root,'node_modules'))
  for (const name of Object.keys(expected)) {
    if (!resolved.has(name)) throw new Error('Missing '+name)
  }
  return {target,packages:Object.fromEntries(resolved)}
}

if (import.meta.main) console.log(JSON.stringify(checkRuntime(process.cwd(),process.argv[2]),null,2))

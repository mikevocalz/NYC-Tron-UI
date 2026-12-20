import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {checkRuntime,dependencies} from '../scripts/runtime.mjs'

for (const target of ['macos','windows']) {
  test(target+' rejects mixed runtimes and package aliases', t=>{
    const root = mkdtempSync(join(tmpdir(),'tron-'))
    t.after(()=>rmSync(root,{recursive:true,force:true}))
    function add(path,name,version) {
      const dir = join(root,'node_modules',path)
      mkdirSync(dir,{recursive:true})
      writeFileSync(join(dir,'package.json'),JSON.stringify({name,version}))
    }
    const pins = dependencies(target)
    assert.throws(()=>checkRuntime(root,target),/Missing/)
    for (const [name,v] of Object.entries({...pins,nitrogen:pins['nitro-core'],'nitro-ui-core':'0.6.1','nitro-hermes':'0.6.1'})) add(name,name,v)
    assert.equal(checkRuntime(root,target).target,target)
    add('react/node_modules/alias','nitro-core',pins['nitro-core'])
    assert.throws(()=>checkRuntime(root,target),/Duplicate/)
    add('react/node_modules/alias','@legendapp/spark','0.0.3')
    assert.throws(()=>checkRuntime(root,target),/Incompatible/)
    add('react/node_modules/alias','expo','55')
    assert.throws(()=>checkRuntime(root,target),/Incompatible/)
    add('react/node_modules/alias','other','1')
    add('nitro-core','nitro-core','0')
    assert.throws(()=>checkRuntime(root,target),/expected/)
  })
}

test('the two standalone hosts resolve the desktop package core version', async () => {
  const {readFileSync} = await import('node:fs')
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const core = manifest.peerDependencies['nitro-core']
  assert.equal(manifest.devDependencies['nitro-core'],core)
  assert.equal(manifest.overrides['nitro-core'],core)
  assert.equal(manifest.overrides.nitrogen,core)
  for (const target of ['macos','windows']) assert.equal(dependencies(target)['nitro-core'],core)
})

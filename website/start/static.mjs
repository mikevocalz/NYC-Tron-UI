import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const here = import.meta.dirname

function npm(args) {
  const result = spawnSync('npm', args, {
    cwd: here, stdio: 'inherit', shell: process.platform === 'win32',
  })
  if (result.status !== 0) throw result.error ?? Error('Start host build failed')
}

// The same Start shell serves every public permalink, even when the site is
// mounted below a project prefix. Only the title and asset depth vary.
export function buildHost(dist) {
  if (!existsSync(join(here, 'node_modules/vite/package.json'))) {
    npm(['ci', '--ignore-scripts'])
  }
  npm(['run', 'build'])
  const client = join(here, 'dist/client')
  cpSync(join(client, 'app.js'), join(dist, 'app.js'))
  // There is no loader data in the SPA shell. Normalize the empty root
  // match's build timestamp so the tracked page hashes are reproducible.
  const shell = readFileSync(join(client, 'index.html'), 'utf8')
    .replace(/i:"__root__#",u:\d+/, 'i:"__root__#",u:0')
  if (!shell.includes('src="/app.js"')) throw Error('Unexpected Start client entry')
  return (title, assets) => shell
    .replaceAll('"/app.js"', `"${assets}app.js"`)
    .replaceAll('"/theme.css"', `"${assets}theme.css"`)
    .replace('Documentation | NYC-Tron UI', () => `${title.replace(/[<>&"]/g, '')} | NYC-Tron UI`)
}

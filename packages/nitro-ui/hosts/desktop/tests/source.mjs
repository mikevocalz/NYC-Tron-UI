// The upstream package ships TS source. Node refuses to strip types in node_modules.
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
const path = new URL('../node_modules/nitro-ui-renderer/src/components/List/ListDataSource.ts',import.meta.url)
const code = stripTypeScriptTypes(readFileSync(path,'utf8'))
export const {ListDataSource} = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

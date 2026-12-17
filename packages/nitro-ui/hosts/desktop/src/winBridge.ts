import type {ViewRef} from 'nitro-ui-renderer'
import type {Action} from './model.ts'

export type Surface = 'list' | 'toolbar' | 'menu'
export type Payload = {
  token:string
  kind:Surface
  items:readonly Action[]
  selectedId?:string
  title?:string
  context?:readonly Action[]
}
type Runtime = {
  __tronMount?: (view:ViewRef, props:Payload)=>void
  __tronReady?: ()=>void
  __tronDispatch?: (token:string,id:string,context:boolean)=>void
}
const host = globalThis as Runtime
const observers = new Set<()=>void>()
const handlers = new Map<string,(id:string,context:boolean)=>void>()
let serial = 0
export const nextToken = () => 'tron-' + (++serial)
export const bridgeReady = () => typeof host.__tronMount === 'function'
export function subscribe(fn:()=>void) {
  observers.add(fn)
  return () => { observers.delete(fn) }
}
export function listen(token:string, handler:(id:string,context:boolean)=>void) {
  handlers.set(token,handler)
  return () => { if (handlers.get(token) === handler) handlers.delete(token) }
}
export function mount(view:ViewRef, payload:Payload) {
  if (!host.__tronMount) throw new Error('TronDesktop.cpp has not launched')
  host.__tronMount(view,payload)
}
host.__tronReady = () => observers.forEach(fn => fn())
host.__tronDispatch = (token,id,context) => handlers.get(token)?.(id,context)

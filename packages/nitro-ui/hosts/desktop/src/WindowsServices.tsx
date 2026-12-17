import {useEffect, useSyncExternalStore, type ReactElement} from 'react'
import {ViewController,renderRoot} from 'nitro-ui-renderer'
import {dispatcher,type Controls} from './model.ts'
import {listen,nextToken} from './winBridge.ts'
import {useWinUI} from './WinControl.tsx'

type Call = (op:string,token:string,options:object)=>void
function call(op:string,token:string,options:object={}) {
  const service = (globalThis as {__tronService?:Call}).__tronService
  if (!service) throw new Error('Install TronDesktop.cpp and launch the Windows host')
  service(op,token,options)
}
function pick(op:'open'|'save',suggestedName='') {
  return new Promise<string|undefined>((resolve,reject)=>{
    const token = nextToken()
    const stop = listen(token,(value,error)=>{
      stop()
      if (error) reject(new Error(value))
      else resolve(value || undefined)
    })
    try {call(op,token,{suggestedName})} catch (error) {stop();reject(error)}
  })
}
export const FilePicker = {
  async open() {
    const path = await pick('open')
    return {canceled:!path,paths:path?[path]:[]}
  },
  async save(options:{suggestedName?:string}={}) {
    const path = await pick('save',options.suggestedName)
    return {canceled:!path,path}
  }
}

export function SystemTray({title,items,onSelect}:Controls & {title:string}) {
  const ready = useWinUI()
  useEffect(()=>{
    if (!ready) return
    const token = nextToken()
    const stop = listen(token,dispatcher({items,onSelect}))
    try { call('tray',token,{title,items}) } catch (error) {stop();throw error}
    return ()=>{stop();call('removeTray',token)}
  },[ready,title,items,onSelect])
  return null
}

type Handle = {close():void,focus():void,onClose(fn:()=>void):()=>void}
export const WindowManager = {
  create(options:{title:string}, render:(handle:Handle)=>ReactElement) {
    const token = nextToken()
    const controller = new ViewController()
    let closed = false
    const listeners = new Set<()=>void>()
    const handle:Handle = {
      close:()=>{if (!closed) call('close',token)},
      focus:()=>{if (!closed) call('focus',token)},
      onClose(fn) { listeners.add(fn); return ()=>{listeners.delete(fn)} }
    }
    const content = render(handle)
    function Root() {
      return useSyncExternalStore(handle.onClose,()=>closed) ? null : content
    }
    const stop = listen(token,()=>{
      closed = true
      stop()
      for (const fn of [...listeners]) fn()
      listeners.clear()
    })
    let created = false
    try {
      call('window',token,{title:options.title,controller})
      created = true
      renderRoot(<Root/>,controller)
    } catch (error) {
      stop()
      if (created) handle.close()
      throw error
    }
    return handle
  }
}

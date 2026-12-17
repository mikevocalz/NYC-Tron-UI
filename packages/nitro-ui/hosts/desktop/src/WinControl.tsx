import {useLayoutEffect, useMemo, useSyncExternalStore} from 'react'
import {Application, registerView, viewPropsSetters, type ViewRef, type SharedViewProps} from 'nitro-ui-renderer'
import {dispatcher, type Controls, type Sources} from './model.ts'
import {bridgeReady,subscribe,listen,mount,nextToken,type Payload,type Surface} from './winBridge.ts'

interface HostProps extends Omit<SharedViewProps,'children'> { payload:Payload }
declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    TronWinControl: {view:ViewRef, props:HostProps}
  }
}

const NativeControl = registerView('TronWinControl', props => {
  const view = Application.createView()
  mount(view,props.payload)
  return view
}, {...viewPropsSetters, payload:(view,next,previous) => {
  if (previous && next !== previous) mount(view,next)
}})

export const useWinUI = () => useSyncExternalStore(subscribe,bridgeReady,()=>false)
export type WindowsProps = Sources & {title?:string, contextMenu?:Controls}
export function WinControl({kind,items,selectedId,title,onSelect,contextMenu}:WindowsProps & {kind:Surface}) {
  const token = useMemo(nextToken,[])
  const select = dispatcher({items,onSelect})
  const context = contextMenu && dispatcher(contextMenu)
  useLayoutEffect(()=>listen(token,(id,secondary)=>secondary ? context?.(id) : select(id)),[token,select,context])
  const payload = useMemo(()=>({token,kind,items,selectedId,title,context:contextMenu?.items}),
    [token,kind,items,selectedId,title,contextMenu?.items])
  return <NativeControl payload={payload} layout={kind==='list' ? {flex:1} : {height:kind==='menu'?40:52}}/>
}

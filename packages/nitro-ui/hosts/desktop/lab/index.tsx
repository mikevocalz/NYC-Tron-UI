import {useMemo, useSyncExternalStore, type ComponentType} from 'react'
import {NavigationContainer, useSplitView} from 'nitro-ui-navigation'
import {Text, View} from 'nitro-ui-renderer'
import {DesktopShell} from '../src/DesktopShell.tsx'
import {DataGrid} from '../src/DataGrid.tsx'
import type {Sources, Toolbar} from '../src/model.ts'
import {records} from './data.ts'

type Host = {SourceList:ComponentType<Sources>, WindowToolbar:ComponentType<Toolbar>}
const folders = [{id:'all',label:'All records',shortcut:'CmdOrCtrl+1'},
  {id:'active',label:'Active',shortcut:'CmdOrCtrl+2'}]

function selection() {
  let id = 'all'
  const listeners = new Set<() => void>()
  return {
    read:() => id,
    select(next:string) {id = next; listeners.forEach(fn => fn())},
    subscribe(fn:() => void) {listeners.add(fn); return () => {listeners.delete(fn)}}
  }
}

function Commands({WindowToolbar}:Pick<Host,'WindowToolbar'>) {
  const split = useSplitView()
  const hidden = split.displayMode === 'detailOnly'
  return <WindowToolbar title="Records" items={[
    {id:'sidebar',label:hidden ? 'Show folders' : 'Hide folders', disabled:split.isCollapsed,shortcut:'CmdOrCtrl+B'},
    {id:'inspect',label:split.isInspectorVisible ? 'Hide details' : 'Details',shortcut:'CmdOrCtrl+I'}
  ]} onSelect={id => {
    if (id === 'inspect') return split.isInspectorVisible ? split.hideInspector() : split.showInspector()
    return hidden ? split.showSidebar() : split.hideSidebar()
  }}/>
}

export function DesktopLab({SourceList,WindowToolbar}:Host) {
  const store = useMemo(selection,[])
  const selected = useSyncExternalStore(store.subscribe,store.read)
  const all = useMemo(() => records(100_000),[])
  const rows = useMemo(() => selected === 'all' ? all : all.filter(row => row.cells[1] === 'Active'),[selected,all])
  return <NavigationContainer>
    <DesktopShell sidebar={show => <SourceList items={folders} selectedId={selected}
      onSelect={id => { store.select(id); show() }}/>}
      placeholder={<Text>Choose a folder</Text>}
      detail={<View layout={{flex:1}}><Commands WindowToolbar={WindowToolbar}/>
        <DataGrid columns={['Name','Status']} rows={rows}/></View>}
      inspectorTitle="Collection" inspector={<Text>{String(rows.length) + ' records'}</Text>}/>
  </NavigationContainer>
}

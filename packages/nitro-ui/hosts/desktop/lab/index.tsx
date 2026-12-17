import {Label as Text, usePalette} from '../src/theme.tsx'
import {useDeferredValue, useMemo, useSyncExternalStore, type ComponentType, type ReactElement} from 'react'
import {NavigationContainer, useNavigation, useSplitView} from 'nitro-ui-navigation'
import {TextInput, View} from 'nitro-ui-renderer'
import {DesktopShell} from '../src/DesktopShell.tsx'
import {DataGrid} from '../src/DataGrid.tsx'
import {featureRows, filterRows} from '../src/features.ts'
import type {Sources, Toolbar} from '../src/model.ts'
import {records} from './data.ts'

type Services = {
  open?:()=>Promise<{canceled:boolean,paths:string[]}>
  newWindow?:(options:{title:string}, render:()=>ReactElement)=>unknown
}
type Host = Services & {SourceList:ComponentType<Sources>, WindowToolbar:ComponentType<Toolbar>}
const folders = [
  {id:'all',label:'All records',symbolName:'tray.full',shortcut:'CmdOrCtrl+1'},
  {id:'active',label:'Active',symbolName:'checkmark.circle',shortcut:'CmdOrCtrl+2'},
  {id:'matrix',label:'Platform support',symbolName:'rectangle.split.3x1',shortcut:'CmdOrCtrl+3'}
]
type State = {id:string,query:string,notice:string}
function selection() {
  let state:State = {id:'all',query:'',notice:''}
  const listeners = new Set<()=>void>()
  return {
    read:() => state,
    update(patch:Partial<State>) {
      state = {...state,...patch}
      listeners.forEach(fn => fn())
    },
    subscribe(fn:() => void) {listeners.add(fn); return () => {listeners.delete(fn)}}
  }
}

function Commands({WindowToolbar,open,newWindow,store,title}:Omit<Host,'SourceList'> & {
  store:ReturnType<typeof selection>,title:string
}) {
  const split = useSplitView()
  const navigation = useNavigation()
  const hidden = split.displayMode === 'detailOnly'
  const actions = useMemo(()=>[
    {id:'sidebar',label:split.isCollapsed ? 'Back to folders' : hidden ? 'Show folders' : 'Hide folders',
      symbolName:'sidebar.left',shortcut:'CmdOrCtrl+B'},
    {id:'inspect',label:split.isInspectorVisible ? 'Hide details' : 'Details',symbolName:'sidebar.right',shortcut:'CmdOrCtrl+I'},
    ...(open ? [{id:'open',label:'Pick file',symbolName:'folder',shortcut:'CmdOrCtrl+O'}] : []),
    ...(newWindow ? [{id:'window',label:'New window',symbolName:'macwindow.badge.plus',shortcut:'CmdOrCtrl+N'}] : [])
  ],[split.isCollapsed,split.isInspectorVisible,hidden,open,newWindow])
  return <WindowToolbar title={title} items={actions} onSelect={async id => {
    try {
      if (id==='open' && open) {
        const result = await open()
        store.update({notice:result.canceled ? 'Selection canceled' : 'Selected ' + result.paths.length + ' file(s). No files were read.'})
      } else if (id==='window' && newWindow) {
        newWindow({title:'Platform support'},()=> <DataGrid columns={['Component','macOS','Windows']} rows={featureRows}/>)
      } else if (id==='inspect') {
        if (split.isInspectorVisible) split.hideInspector()
        else split.showInspector()
      } else if (id==='sidebar') {
        if (split.isCollapsed) navigation.goBack()
        else if (hidden) split.showSidebar()
        else split.hideSidebar()
      }
    } catch (error) {
      store.update({notice:error instanceof Error ? error.message : 'Desktop action failed'})
    }
  }}/>
}

export function DesktopLab({SourceList,...host}:Host) {
  const palette = usePalette()
  const store = useMemo(selection,[])
  const {id,query,notice} = useSyncExternalStore(store.subscribe,store.read)
  const search = useDeferredValue(query)
  const matrix = id==='matrix'
  const title = folders.find(folder=>folder.id===id)!.label
  const all = useMemo(() => records(100_000),[])
  const rows = useMemo(() => filterRows(matrix ? featureRows : all,search,id==='active'),[id,search,all,matrix])
  const count = String(rows.length) + (matrix ? ' components' : ' records')
  return <NavigationContainer>
    <DesktopShell sidebarTitle="Collections" detailTitle="Tron Desktop" initialRouteName="Detail" sidebarWidth={228} minimumDetailWidth={360}
      sidebar={show => <SourceList items={folders} selectedId={id}
        onSelect={next => { store.update({id:next,query:'',notice:''}); show() }}/>}
      placeholder={<Text>Choose a folder</Text>}
      detail={<View style={{background:palette.surface}} layout={{flex:1}}>
        <Commands {...host} store={store} title={title}/>
        <View layout={{padding:16,gap:10}}>
          <Text fontSize={23} fontWeight="bold">{title}</Text>
          <TextInput key={id} defaultValue={query} layout={{height:36}}
            placeholder={matrix ? 'Find a component' : 'Search by name or status'}
            onTextChanged={change=>{if (!change.markedTextRange) store.update({query:change.text})}}/>
          <Text color={palette.muted} fontSize={14}>{notice || count}</Text>
        </View>
        <DataGrid columns={matrix?['Component','macOS','Windows']:['Name','Status']} rows={rows}/>
      </View>}
      inspectorTitle="Details" inspector={<View style={{background:palette.surface}} layout={{flex:1,padding:16,gap:12}}>
        <Text fontWeight="semibold">{title}</Text><Text>{count}</Text>
        <Text>{matrix ? 'Windows native controls require the C++ adapter. Without it, the toolbar and sidebar use renderer gestures.' :
          'The grid recycles rows. Search filters the entire collection, including rows outside the window.'}</Text>
      </View>}/>
  </NavigationContainer>
}

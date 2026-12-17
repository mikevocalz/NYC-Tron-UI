import {Label as Text} from './theme.tsx'
import {useLayoutEffect, useMemo} from 'react'
import {ScrollView, ScrollViewContent, TapGestureRecognizer, View} from 'nitro-ui-renderer'
import {WinControl,useWinUI,type WindowsProps} from './WinControl.tsx'
import {KeyboardShortcuts} from './KeyboardShortcuts.ts'
import {dispatcher,type Toolbar,type Action} from './model.ts'

function Command({item,selected,invoke}: {item:Action,selected?:boolean,invoke:(id:string)=>void}) {
  const tap = useMemo(() => new TapGestureRecognizer(),[])
  useLayoutEffect(() => {
    tap.onTap = () => invoke(item.id)
    return () => { tap.onTap = undefined }
  },[tap,item.id,invoke])
  return <View gestureRecognizers={item.disabled ? [] : [tap]} layout={{padding:10}}
    style={{opacity:item.disabled ? 0.55 : 1}}>
    <Text fontWeight={selected ? 'bold' : 'regular'}>{item.label}</Text>
  </View>
}

export function SourceList(props: WindowsProps) {
  if (useWinUI()) return <><KeyboardShortcuts platform="windows" {...props}/><WinControl kind="list" {...props}/></>
  const select = dispatcher(props)
  return <ScrollView layout={{flex:1}}><ScrollViewContent>
    <KeyboardShortcuts platform="windows" {...props}/>
    {props.items.map(item => <Command key={item.id} item={item} selected={props.selectedId === item.id} invoke={select}/>)}
  </ScrollViewContent></ScrollView>
}
export function WindowToolbar(props: Toolbar & WindowsProps) {
  if (useWinUI()) return <><KeyboardShortcuts platform="windows" {...props}/><WinControl kind="toolbar" {...props}/></>
  const select = dispatcher(props)
  return <View layout={{flexDirection:'row',alignItems:'center',flexWrap:'wrap'}}>
    <KeyboardShortcuts platform="windows" {...props}/>
    <Text layout={{flex:1}}>{props.title}</Text>
    {props.items.map(item => <Command key={item.id} item={item} invoke={select}/>)}
  </View>
}


export function MenuBar(props:Toolbar) {
  const native = useWinUI()
  return native ? <><KeyboardShortcuts platform="windows" {...props}/><WinControl kind="menu" {...props}/></>
    : <WindowToolbar {...props}/>
}
export {useWinUI}
export {FilePicker,WindowManager,SystemTray} from './WindowsServices.tsx'

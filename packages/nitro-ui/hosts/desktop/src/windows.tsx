import {Label as Text} from './theme.tsx'
import {View} from 'nitro-ui-renderer'
import {WinControl,useWinUI,type WindowsProps} from './WinControl.tsx'
import {KeyboardShortcuts} from './KeyboardShortcuts.ts'
import type {Toolbar} from './model.ts'

// nitro-ui-windows 0.0.10 makes a tappable View a UIA Button, but not a tab stop, and it has no
// selected state. Commands therefore render only as the bridge's ListView and CommandBar, which
// take keyboard focus, activate with Enter or Space and report selection to Narrator. Until the
// launch hook installs the bridge, shortcuts stay bound and the surface shows a status line.
function Pending({title}:{title?:string}) {
  return <View layout={{padding:10}}><Text>{(title ? title + ': ' : '') + 'loading commands'}</Text></View>
}

export function SourceList(props: WindowsProps) {
  const native = useWinUI()
  return <><KeyboardShortcuts platform="windows" {...props}/>
    {native ? <WinControl kind="list" {...props}/> : <Pending title={props.title}/>}</>
}
export function WindowToolbar(props: Toolbar & WindowsProps) {
  const native = useWinUI()
  return <><KeyboardShortcuts platform="windows" {...props}/>
    {native ? <WinControl kind="toolbar" {...props}/> : <Pending title={props.title}/>}</>
}

export function MenuBar(props:Toolbar) {
  const native = useWinUI()
  return native ? <><KeyboardShortcuts platform="windows" {...props}/><WinControl kind="menu" {...props}/></>
    : <WindowToolbar {...props}/>
}
export {useWinUI}
export {FilePicker,WindowManager,SystemTray} from './WindowsServices.tsx'

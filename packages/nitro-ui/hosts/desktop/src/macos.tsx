import {KeyboardShortcuts} from './KeyboardShortcuts.ts'
import {useEffect} from 'react'
import {
  DesktopDialog, DesktopMenu, DesktopTray, DesktopWindowManager, createDesktopWindow,
  SourceList as NativeSources, WindowToolbar as NativeToolbar, assertMacOSSupported,
  type MenuItem, type TrayOptions,
} from 'nitro-ui-desktop'
import {dispatcher, type Controls, type Sources, type Toolbar} from './model.ts'

export function SourceList(props: Sources) {
  assertMacOSSupported('SourceList')
  return <><KeyboardShortcuts platform="macos" {...props}/><NativeSources layout={{flex:1}} items={[...props.items]} selectedId={props.selectedId}
    onSelect={dispatcher(props)}/></>
}

export function WindowToolbar(props: Toolbar) {
  assertMacOSSupported('WindowToolbar')
  return <><KeyboardShortcuts platform="macos" {...props}/><NativeToolbar title={props.title} displayMode="iconAndLabel"
    items={props.items.map(item => ({...item,kind:'button'}))}
    onItemPress={dispatcher(props)}/></>
}

function menu(props: Controls): MenuItem[] {
  const select = dispatcher(props)
  return props.items.map(({id,label,disabled,shortcut}) => ({
    id,label,enabled:!disabled,shortcut,onClick:() => select(id)
  }))
}

// One owner for the application menu, above all secondary windows.
export function MenuBar({title,items,onSelect}: Toolbar) {
  useEffect(() => {
    DesktopMenu.setApplicationMenu([{label:title,submenu:menu({items,onSelect})}])
    return () => DesktopMenu.resetApplicationMenu()
  },[title,items,onSelect])
  return null
}

export function ContextMenu(props: Controls, location: Parameters<typeof DesktopMenu.showContextMenu>[1]) {
  DesktopMenu.showContextMenu(menu(props),location)
}

export function SystemTray({options,items,onSelect}: Controls & {options:TrayOptions}) {
  useEffect(() => {
    const actions = menu({items,onSelect})
    const tray = new DesktopTray(options)
    try { tray.setMenu(actions) } catch (error) { tray.remove(); throw error }
    return () => tray.remove()
  },[options,items,onSelect])
  return null
}

export const WindowManager = {create:createDesktopWindow, manager:DesktopWindowManager}
export const FilePicker = {
  open:(options?: Parameters<typeof DesktopDialog.showOpenDialog>[0]) => DesktopDialog.showOpenDialog(options),
  save:(options?: Parameters<typeof DesktopDialog.showSaveDialog>[0]) => DesktopDialog.showSaveDialog(options)
}
export {DesktopClipboard, DesktopNotifications, DesktopShortcuts, useDesktopInteraction} from 'nitro-ui-desktop'

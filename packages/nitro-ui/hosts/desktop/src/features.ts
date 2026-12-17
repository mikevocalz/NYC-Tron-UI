import type {Row} from './model.ts'

export const features = [
  ['DesktopShell', 'Split navigator', 'Split navigator'],
  ['SourceList', 'NSOutlineView', 'ListView'],
  ['WindowToolbar', 'NSToolbar', 'CommandBar'],
  ['SplitView', 'Native split', 'Native split'],
  ['Inspector', 'Native pane', 'Native pane'],
  ['MenuBar', 'App menu', 'MenuBar'],
  ['ContextMenu', 'Popup menu', 'MenuFlyout'],
  ['DataGrid', 'Virtual list', 'Virtual list'],
  ['FilePicker', 'Open and save panels', 'Storage pickers'],
  ['WindowManager', 'AppKit window', 'WinUI window'],
  ['SystemTray', 'Status item', 'Notification icon'],
  ['KeyboardShortcuts', 'Command', 'Control']
] as const

export const featureRows: Row[] = features.map(cells => ({id:cells[0],cells}))

export function filterRows(rows:readonly Row[],query:string,active:boolean) {
  const key = query.trim().toLowerCase()
  if (!key && !active) return rows
  return rows.filter(row => (!active || row.cells[1]==='Active') &&
    (!key || row.cells.some(cell=>cell.toLowerCase().includes(key))))
}

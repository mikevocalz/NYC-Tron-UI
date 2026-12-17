import type {ReactElement} from 'react'
import {
  DesktopApp, createDesktopWindow,
  type DesktopWindow, type DesktopWindowOptions, type DisplayInfo, type WindowFrame,
} from 'nitro-ui-desktop'

export {
  DesktopApp, DesktopDialog, DesktopMenu, DesktopShell as SystemShell,
  DesktopWindowManager, addWindowDragRegion, attachDesktopInteraction,
  type DesktopSubscription, type DesktopWindow, type DesktopWindowOptions,
  type DisplayInfo, type MenuItem, type TitleBarStyle, type WindowFrame,
} from 'nitro-ui-desktop'

export interface HostDisplay {
  id:string
  primary:boolean
  origin:{x:number, y:number}
  bounds:WindowFrame
  scaleFactor:number
}

/** NSScreen positions already use logical points from the primary display's top left. */
export function toHostDisplays(screens:readonly DisplayInfo[]):HostDisplay[] {
  if (screens.filter(s=>s.isPrimary).length !== 1) throw new Error('Expected one primary display')
  const ids = new Set<string>()
  return screens.map(({id,isPrimary,frame,visibleFrame,scaleFactor})=>{
    const {x,y,width,height} = visibleFrame
    if (!id || ids.has(id) || ![frame.x,frame.y,x,y,width,height,scaleFactor].every(Number.isFinite)
      || width<=0 || height<=0 || scaleFactor<=0) throw new Error('Invalid desktop display')
    ids.add(id)
    return {id,primary:isPrimary,origin:{x:frame.x,y:frame.y},bounds:{...visibleFrame},scaleFactor}
  })
}

export function getDisplays() {
  return toHostDisplays(DesktopApp.getScreens())
}

export function observeDisplays(listener:(displays:readonly HostDisplay[])=>void) {
  return DesktopApp.onScreensChanged(screens=>listener(toHostDisplays(screens)))
}

export interface WindowControllerOptions {
  beforeClose?:(key:string)=>boolean | Promise<boolean>
  onError?:(error:unknown)=>void
}

/**
 * Own secondary roots above the navigation tree. Each application key maps to
 * one NSWindow. An asynchronous decision vetoes the initial close synchronously
 * and only retries that same window after approval.
 */
export function createMacOSWindowHost(policy:WindowControllerOptions = {}) {
  const windows = new Map<string,DesktopWindow>()
  const opening = new Set<string>()
  function open(key:string, options:DesktopWindowOptions, render:(window:DesktopWindow)=>ReactElement) {
    if (!key.trim() || opening.has(key)) throw new Error('Missing or reentrant window key')
    const current = windows.get(key)
    if (current) {
      current.show()
      current.focus()
      return current
    }

    opening.add(key)
    let created:DesktopWindow | undefined
    try {
      const win = createDesktopWindow(options, window=>{
        created = window
        return render(window)
      })
      const closed = win.onClose(()=>{
        if (windows.get(key) === win) windows.delete(key)
        closed.remove()
      })
      const guard = policy.beforeClose
      if (guard) {
        let pending = false
        let approved = false
        const report = (error:unknown) => {
          pending = false
          try { (policy.onError ?? console.error)(error) } catch { console.error(error) }
        }
        win.setShouldCloseHandler(()=>{
          if (approved) return true
          if (pending) return false
          pending = true
          try {
            const result = guard(key)
            if (typeof result === 'boolean') {
              pending = false
              return result
            }
            void result.then(allow=>{
              pending = false
              if (allow !== true || windows.get(key) !== win) return
              approved = true
              try { win.close() } finally { approved = false }
            }).catch(report)
          } catch (error) { report(error) }
          return false
        })
      }
      windows.set(key,win)
      return win
    } catch (error) {
      created?.destroy()
      throw error
    } finally {
      opening.delete(key)
    }
  }
  return {
    open,
    get:(key:string)=>windows.get(key),
    close:(key:string)=>windows.get(key)?.close(),
    closeAll() {
      for (const win of [...windows.values()]) win.close()
    },
    getDisplays,
    observeDisplays,
  }
}

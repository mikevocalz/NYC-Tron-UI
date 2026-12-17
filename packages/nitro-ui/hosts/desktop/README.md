# Tron desktop preview

Use this isolated source package with NitroUI 0.6.1, React 19.3.0 and either nitro-ui-macos 0.0.10 or nitro-ui-windows 0.0.10. Add nitro-ui-desktop 0.0.10 to the Mac target. These hosts resolve nitro-core nightly 137. Keep the host outside Spark, RNW and the main pnpm dependency graph. Do not link two Nitro runtimes into one app. The package is private and has no release approval.

## Choose the host

| Feature | NitroUI Mac | NitroUI Windows preview | Additional native host |
| --- | --- | --- | --- |
| DesktopShell, SplitView, Inspector | Native split navigator | Native split navigator | Fluent shell reuses NavigationView |
| SourceList, WindowToolbar | AppKit controls | WinUI ListView and CommandBar via C++ | Fluent NavigationView and CommandBar |
| DataGrid | Read-only recycled List | Read-only recycled List | Swift NSTableView or WinUI.TableView |
| KeyboardShortcuts | Root listener or menu accelerator | Root listener | WinUI KeyboardAccelerator |
| MenuBar, ContextMenu | DesktopMenu | MenuBar and MenuFlyout via C++ | Fluent MenuBar and MenuFlyout |
| FilePicker, WindowManager, SystemTray | DesktopDialog, window roots and DesktopTray | WinRT pickers, secondary React roots and shell icon | C# pickers, windows and NotifyIcon |

The Swift package and [Windows library](windows/README.md) are direct native integrations. Neither registers a JavaScript bridge. The C# Windows App SDK 1.8 project cannot be dropped into the NitroUI C++ runtime. The separate C++ adapter mounts native Windows controls in the NitroUI renderer. Check assistive technology before using the preview in production.

## Enable the NitroUI Windows bridge

After initializing the Windows app, copy `windows/native/TronDesktop.cpp` from the installed package to the app’s `windows/native/` directory and rebuild. The host compiles this file directly. It uses the renderer internals of nitro-ui-windows 0.0.10. Recheck those headers on every version change.

The app can read `useWinUI()` to check readiness. The launch hook installs the bindings after the first root appears. Until ready, lists and toolbars use gestures and key listeners, MenuBar uses toolbar actions, and file and window calls throw. Restart after a full JS runtime reload if the one-time launch hook has already run.

Pass `contextMenu={{items,onSelect}}` to a Windows SourceList or WindowToolbar. Use one SystemTray with title, items and onSelect. FilePicker.open selects a single file and FilePicker.save accepts a suggestedName. WindowManager.create accepts a title and render callback. Each window owns a controller and supports focus, close and onClose. Popups, tray events and screen reader behavior require a signed-in Windows session for acceptance.

## Try the lab

From this directory run `npm ci --legacy-peer-deps --ignore-scripts`, then `npm run typecheck`, `npm test` and `npm run bench`. The install tests the TypeScript libraries without installing a native app. In a separate initialized NitroUI app, install a tarball made with `npm pack` here, install its matching peers and register this entry point.

```tsx
import {registerApp} from 'nitro-ui-renderer'
import {DesktopLab} from '@nyc-tron/desktop/lab'
import {SourceList, WindowToolbar} from '@nyc-tron/desktop/windows'

registerApp(() => <DesktopLab SourceList={SourceList} WindowToolbar={WindowToolbar}/>)
```

For macOS change the last import to `@nyc-tron/desktop/macos`. Use separate entry points so the Windows bundle never imports AppKit. Choose All records or Active, toggle the inspector, hide and restore folders, then resize the window. Confirm 100,000 and 50,000 rows respectively. The benchmark times JS preparation and NitroUI source replacement only. Measure frame time, startup and memory on release builds separately.

## Integrate

Mount DesktopShell under the app's NavigationContainer. Commit the app route before calling the sidebar's showDetail callback. Keep selections, unsaved edits and session state above the split. Use the SplitView navigator directly for multiple detail routes and useInspector inside a screen for show, hide and visible. Pass immutable rows and globally unique stable IDs. DataGrid renders text columns and does not implement spreadsheet editing.

On macOS keep one MenuBar and SystemTray above secondary roots. ContextMenu accepts commands and a view-relative location. FilePicker.open and FilePicker.save preserve native cancellation results. WindowManager.create accepts window options and a render callback. Keep global shortcuts opt-in. Use one owner per shortcut to avoid collisions between menus and root listeners. On Windows the renderer controls bind their own shortcuts. Supported local chords use CmdOrCtrl, Alt or Shift with one letter or digit.

Run `swift test --package-path macos` on a Mac and the Windows smoke app on a signed-in Windows machine. Before release, test keyboard-only navigation, VoiceOver and Narrator, large text, high contrast, RTL, drag cancellation, file cancellation, repeated window close and tray disposal. Record the host and OS version for each result.

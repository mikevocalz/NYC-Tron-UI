# Tron desktop preview

Use this isolated source package with NitroUI 0.6.1, React 19.3.0 and either nitro-ui-macos 0.0.10 or nitro-ui-windows 0.0.10. Add nitro-ui-desktop 0.0.10 to the Mac target. The generated app pins nitro-core and nitrogen to nightly 145 across both hosts. Both upstream 0.0.10 CLIs require nightly 137. The preview generator records a Bun patch that changes their exact requirement to nightly 145. Keep the generated patches and lockfile together. This is an experimental host configuration. Run the runtime check after installing the archive. Native builds must pass on each platform before release. Use a standalone Bun project outside the main pnpm dependency graph. Do not link two Nitro runtimes into one app. The package is private and has no release approval.

Use Node 24 and Bun 1.4.5.

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm run build
```

On macOS run `npm run desktop -- macos ../TronLab`. On Windows run `npm run desktop -- windows ../TronLab`. Choose a new directory outside the workspace for an independent project. The npm command installs development tools only. Bun installs the app and the generator verifies each runtime pin. Check `runtime.json` for the installed versions and archive hash.

From the generated project, run `bun run verify:runtime` after dependency changes. Build with `bunx nitro-ui-macos build --release` or `bunx nitro-ui-windows build --jobs 3`. The generator applies the Mac selection patch or installs the Windows bridge automatically. The manual instructions below cover custom hosts.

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

## AppKit controls and window services

Import native form controls, Sidebar, DragDropView and Tooltip from `@nyc-tron/desktop/macos/controls`. Use `@nyc-tron/desktop/macos/services` for display observation and keyed secondary windows. The window owner can veto closure while an asynchronous save finishes. These are new APIs. Drag sources offer copies only. Anchored popovers and automatic title bar inset measurement have no equivalent in this package.

## Mac selection contrast

For a Bun Mac app using nitro-ui-desktop 0.0.10 run `node node_modules/@nyc-tron/desktop/macos/install-selection.mjs` in the app before building. Commit the generated Bun patch, package manifest and lockfile together. The patch scopes selection drawing to source-list rows in this host. It uses system colors and keeps the normal AppKit disclosure, focus, keyboard and selection behavior. The installer rejects other versions. The lab tests contrast over the actual selected label in both appearances.

## Enable the NitroUI Windows bridge

After initializing the Windows app, copy `windows/native/TronDesktop.cpp` from the installed package to the app’s `windows/native/` directory and rebuild. The host compiles this file directly. It uses the renderer internals of nitro-ui-windows 0.0.10. Recheck those headers on every version change.

The app can read `useWinUI()` to check readiness. The launch hook installs the bindings after the first root appears. Until ready, lists, toolbars and MenuBar keep their shortcuts bound and show a loading status line instead of commands, and file and window calls throw. The NitroUI Windows renderer does not make a tappable view a tab stop or report its selection, so commands render only as the bridge's ListView and CommandBar. After a full runtime reload, the adapter waits up to five seconds for the replacement root and reattaches. If a slow reload misses that window, restart the app.

Pass `contextMenu={{items,onSelect}}` to a Windows SourceList or WindowToolbar. Use one SystemTray with title, items and onSelect. FilePicker.open selects a single file and FilePicker.save accepts a suggestedName. WindowManager.create accepts a title and render callback. Each window owns a controller and supports focus, close and onClose. Popups, tray events and screen reader behavior require a signed-in Windows session for acceptance.

## Try the lab

From this directory run `npm ci --legacy-peer-deps --ignore-scripts`, then `npm run typecheck`, `npm test` and `npm run bench`. The install tests the TypeScript libraries without installing a native app. In a separate initialized NitroUI app, install a tarball made with `npm run build` and `npm run pack:desktop` here, install its matching peers and register this entry point.

```tsx
import {registerApp} from 'nitro-ui-renderer'
import {DesktopLab} from '@nyc-tron/desktop/lab'
import {SourceList, WindowToolbar, FilePicker, WindowManager} from '@nyc-tron/desktop/windows'

registerApp(() => <DesktopLab SourceList={SourceList} WindowToolbar={WindowToolbar} open={FilePicker.open} newWindow={WindowManager.create}/>)
```

For macOS change the last import to `@nyc-tron/desktop/macos`. Use separate entry points so the Windows bundle never imports AppKit. Choose All records or Active, toggle the inspector, hide and restore folders, then resize the window. Confirm 100,000 and 50,000 rows respectively. The benchmark times JS preparation and NitroUI source replacement only. Measure frame time, startup and memory on release builds separately.

## Integrate

Mount DesktopShell under the app's NavigationContainer. Commit the app route before calling the sidebar's showDetail callback. Keep selections, unsaved edits and session state above the split. Use the SplitView navigator directly for multiple detail routes and useInspector inside a screen for show, hide and visible. Pass immutable rows and globally unique stable IDs. DataGrid renders text columns and does not implement spreadsheet editing.

On macOS keep one MenuBar and SystemTray above secondary roots. ContextMenu accepts commands and a view-relative location. FilePicker.open and FilePicker.save preserve native cancellation results. WindowManager.create accepts window options and a render callback. Keep global shortcuts opt-in. Use one owner per shortcut to avoid collisions between menus and root listeners. On Windows the renderer controls bind their own shortcuts. Supported local chords use CmdOrCtrl, Alt or Shift with one letter or digit.

Run `swift test --package-path macos` on a Mac and the Windows smoke app on a signed-in Windows machine. Before release, test keyboard-only navigation, VoiceOver and Narrator, large text, high contrast, RTL, drag cancellation, file cancellation, repeated window close and tray disposal. Record the host and OS version for each result.

## Acceptance and comparison

The lab opens with 100,000 records. Choose Active to keep 50,000, then search for a name. Platform support lists the twelve controls and their host implementations. Pick file reports the number of selections without reading contents. New window opens the comparison independently. Use Command on Mac or Control on Windows with 1, 2 and 3 for the sidebar, B for folders, I for details, O for the picker and N for a second window. In narrow layouts the folders command returns to the source list.

Use DesktopTheme.Provider from the theme subpath to supply light and dark surface, foreground and muted colors. Explicit text color takes precedence.

The desktop workflow installs the packed source into fresh apps. The Windows job extracts a debug ZIP before launching it. The Mac job packages the clean ad hoc signed Release app before adding a test-only AppKit capture harness. The workflow retains internal archives, build logs, light, dark and narrow images for 14 days. These builds are for testing. They have no public distribution signature or notarization. Windows requires the Windows App Runtime. The Mac test exercises sidebar selection. An automated appearance check cannot establish VoiceOver or Narrator usability.

The benchmark artifact contains raw millisecond samples, median and 95th percentile across 20 paired runs. NitroUI and Tron receive the same immutable fixture, filter and restore operations, and real ListDataSource. They alternate order after two warmups. Compare each pair on the same runner. Native startup measurements from a Windows debug build are separate from JavaScript timings and from Mac Release performance.

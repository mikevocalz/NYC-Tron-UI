# Windows Fluent host

This project adds native controls and services to Tron's C# WinUI 3 host. It runs on the .NET 10 and Windows App SDK 1.8 line. Keep this project separate from the NitroUI Windows C++ host and from the RNW Fabric component. It exposes C# APIs to the app. It does not register a JavaScript module.

## Build and smoke test

Use Windows 10 build 19041 or later with a signed-in desktop, .NET 10, Windows App SDK 1.8 runtime and Visual Studio's WinUI workload. Build the project from this folder. If you reference the library in a host that pins an earlier App SDK patch, align that host with the version in the project first.

```powershell
dotnet build NYCTron.Desktop.csproj -p:Platform=x64 -r win-x64
dotnet build Smoke/Smoke.csproj -p:Platform=x64 -r win-x64
$exe = Get-ChildItem Smoke/bin -Recurse -Filter Smoke.exe | Select-Object -First 1
if (!$exe) { throw "Build the smoke app first." }
$process = Start-Process -FilePath $exe.FullName -PassThru
if (!$process.WaitForExit(30000)) { $process.Kill(); throw "Smoke test timed out." }
if ($process.ExitCode -ne 0) { throw "Smoke test failed." }
```

The smoke app creates native controls, rejects duplicate shortcuts, opens one window twice, checks that it reused the first window, cancels a close and checks the window stays registered, closes it and checks that Show then creates a new window, then exits. Repeat with arm64 and win-arm64 on ARM hardware.

## Integrate with an app

Reference NYCTron.Desktop.csproj from the host and import NYCTron.Desktop. Use the window's UI thread throughout. Supply the existing Fluent NavigationView so the app keeps its router, pane callbacks and committed selection. Do not reparent a control that already has a visual parent.

```csharp
// openCommand is an app-owned ICommand. navigation is the existing NavigationView.
var open = new ActionItem("Open", openCommand, new Shortcut(Windows.System.VirtualKey.O));
var menu = DesktopControls.MenuBar([new("File", [open])]);
var toolbar = DesktopControls.WindowToolbar("Document commands", [open]);
var table = DesktopControls.DataGrid("Documents", documents, [new("Name", "Name")]);
table.ContextFlyout = DesktopControls.ContextMenu([open]);
DesktopControls.DesktopShell(navigation, table);
```

Mount the menu and toolbar above the navigation in separate auto-sized rows. Mount only one menu bar per window to avoid duplicate accelerators. Commands receive a null parameter. Raise CanExecuteChanged when availability changes. The table uses [WinUI.TableView](https://github.com/w-ahmad/WinUI.TableView) (MIT), with read-only text columns and host-provided property paths. For AOT, use bindable row models with generated WinRT metadata.

Call FilePicker.OpenAsync(window, ".txt"), FolderAsync(window) or SaveAsync(window, "Notes", "Text", ".txt") on the FilePicker class. Cancellation returns null. The app handles reading and writing files.

Keep one WindowManager per UI thread. Show(id, title, factory) creates content once and activates the existing window on subsequent calls. Call Close(id) or CloseAll() as appropriate. A host can cancel a close by setting Handled in Window.Closed; the window stays registered until WinUI destroys it, so Show, Close and CloseAll keep finding it. Keep SystemTray alive until the owning window closes, dispose it on the UI thread, then release the caller-owned icon. The tray uses Windows Forms NotifyIcon and the Windows notification area. Double-click invokes the supplied activation callback.

Verify file picker cancellation, tray removal and activation, Narrator labels, high contrast, keyboard invocation and dismissal, RTL layout and pane resizing on Windows. The smoke app does not automate those checks.

## NitroUI target

The separate C++ integration in [native/TronDesktop.cpp](native/TronDesktop.cpp) is built by nitro-ui-windows, outside this C# project. See the [package instructions](../README.md) for installation.

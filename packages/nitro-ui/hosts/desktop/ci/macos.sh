#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="${RUNNER_TEMP:?Set RUNNER_TEMP to an empty CI workspace}/TronLab"
out="$RUNNER_TEMP/evidence/mac"
mkdir -p "$out"
mkdir "$work"
exec > >(tee "$out/build.log") 2>&1

# The newest installed Xcode may be newer than the runner's default.
if [[ -z "${DEVELOPER_DIR:-}" ]]; then
  latest=$(python3 - <<'PY'
import glob, re
paths = glob.glob('/Applications/Xcode_*.app')
def version(path):
    return tuple(map(int,re.findall(r'\d+',path)))
print(max(paths,key=version) if paths else '')
PY
)
  if [[ -n "$latest" ]]; then export DEVELOPER_DIR="$latest/Contents/Developer"; fi
fi
xcodebuild -version
swift --version
bun --version
archive=$(npm pack --silent --pack-destination "$work")
cd "$work"
printf '%s\n' '{"name":"tronlab","type":"module","private":true}' > package.json
bun add "$work/$archive" react@19.3.0 nitro-ui-renderer@0.6.1 nitro-ui-navigation@0.6.1 \
  nitro-ui-runtime@0.6.1 nitro-ui-macos@0.0.10 nitro-ui-desktop@0.0.10
node node_modules/@nyc-tron/desktop/macos/install-selection.mjs
mkdir -p src
cat >src/index.tsx <<'APP'
import {registerApp} from 'nitro-ui-renderer'
import {DesktopLab} from '@nyc-tron/desktop/lab'
import {SourceList,WindowToolbar,FilePicker,WindowManager} from '@nyc-tron/desktop/macos'
registerApp(() => <DesktopLab SourceList={SourceList} WindowToolbar={WindowToolbar} open={FilePicker.open} newWindow={WindowManager.create}/>)
APP
bunx nitro-ui-macos init --name TronLab --bundle-id com.nyctron.desktop.lab

# Keep test code out of the internal app archive. Package the clean build before
# adding the temporary runner to the generated target for screenshot testing.
bunx nitro-ui-macos build --release --jobs 3
app=macos/build/release/TronLab.app
codesign --verify --deep --strict "$app"
zip="TronLab-macOS-$(uname -m).zip"
ditto -c -k --sequesterRsrc --keepParent "$app" "$out/$zip"
(cd "$out" && shasum -a 256 "$zip" > "$zip.sha256")

# Use AppKit's own view cache. This records only our content, without any
# desktop screen capture, permission prompts or coordinates tied to a monitor.
main=macos/Sources/TronLab/main.swift
python3 - "$main" <<'PY'
from pathlib import Path
import sys
path = Path(sys.argv[1])
text = path.read_text()
marker = 'super.applicationDidFinishLaunching(notification)'
if text.count(marker) != 1:
    raise RuntimeError('Unexpected NitroUI application delegate')
path.write_text(text.replace(marker, marker + '\n    Task { @MainActor in await self.runSnapshots() }'))
PY
cat >>"$main" <<'SWIFT'

extension AppDelegate {
  func runSnapshots() async {
    do {
      guard let directory = ProcessInfo.processInfo.environment["TRON_OUTPUT"] else {
        throw CaptureFailure.missingOutput
      }
      let output = URL(fileURLWithPath: directory, isDirectory: true)
      var source: NSOutlineView?
      for _ in 0..<120 {
        if let content = window?.contentView,
           let outline = findSources(content), outline.numberOfRows >= 2 {
          source = outline
          break
        }
        try await Task.sleep(for: .milliseconds(150))
      }
      guard let window, let outline = source else { throw CaptureFailure.missingSidebar }
      let target = outline.selectedRow == 1 ? 0 : 1
      outline.selectRowIndexes(IndexSet(integer: target), byExtendingSelection: false)
      try await Task.sleep(for: .seconds(2))
      guard let content = window.contentView,
            findSources(content)?.selectedRow == target else { throw CaptureFailure.selection }
      print("Tron source selection committed at row", target)
      for (name, appearance, width) in [
        ("light", NSAppearance.Name.aqua, 960.0),
        ("dark", NSAppearance.Name.darkAqua, 960.0),
        ("narrow", NSAppearance.Name.aqua, 460.0)
      ] {
        NSApp.appearance = NSAppearance(named: appearance)
        window.setContentSize(NSSize(width: width, height: 640))
        try await Task.sleep(for: .seconds(1))
        guard let view = window.contentView else { throw CaptureFailure.noContent }
        view.layoutSubtreeIfNeeded()
        window.displayIfNeeded()
        guard let image = view.bitmapImageRepForCachingDisplay(in: view.bounds) else {
          throw CaptureFailure.bitmap
        }
        view.cacheDisplay(in: view.bounds, to: image)
        guard let png = image.representation(using: .png, properties: [:]) else {
          throw CaptureFailure.bitmap
        }
        try png.write(to: output.appendingPathComponent(name + ".png"), options: .atomic)
        print(name, image.pixelsWide, image.pixelsHigh)
        if name != "narrow" {
          guard let outline = findSources(view), outline.selectedRow == target,
                let cell = outline.view(atColumn: 0, row: target, makeIfNecessary: false) as? NSTableCellView,
                let label = cell.textField, !label.stringValue.isEmpty else { throw CaptureFailure.selection }
          let rect = label.convert(label.bounds, to: view)
          let sx = CGFloat(image.pixelsWide) / view.bounds.width
          let sy = CGFloat(image.pixelsHigh) / view.bounds.height
          let top = view.isFlipped ? rect.minY : view.bounds.height - rect.maxY
          let region = CGRect(x: rect.minX*sx, y: top*sy, width: min(40,rect.width)*sx, height:rect.height*sy)
          guard let crop = image.cgImage?.cropping(to: region.integral) else { throw CaptureFailure.bitmap }
          let sample = NSBitmapImageRep(cgImage: crop)
          var levels = [Double]()
          for y in 0..<sample.pixelsHigh {
            for x in 0..<sample.pixelsWide {
              guard let rgb = sample.colorAt(x: x, y: y)?.usingColorSpace(.sRGB) else { continue }
              func linear(_ channel: CGFloat) -> Double {
                let c = Double(channel)
                return c <= 0.04045 ? c / 12.92 : pow((c+0.055)/1.055, 2.4)
              }
              levels.append(0.2126*linear(rgb.redComponent) + 0.7152*linear(rgb.greenComponent) + 0.0722*linear(rgb.blueComponent))
            }
          }
          levels.sort()
          guard levels.count > 20 else { throw CaptureFailure.bitmap }
          let ratio = (levels[levels.count*98/100]+0.05)/(levels[levels.count*2/100]+0.05)
          print(name, "selected label contrast", ratio)
          guard ratio >= 4.5 else { throw CaptureFailure.selection }
        }
      }
      NSApp.terminate(nil)
    } catch {
      print("Desktop Lab snapshot failure", error)
      exit(1)
    }
  }

  private func findSources(_ view: NSView) -> NSOutlineView? {
    if let outline = view as? NSOutlineView { return outline }
    for child in view.subviews {
      if let match = findSources(child) { return match }
    }
    return nil
  }
  private enum CaptureFailure: Error { case missingOutput, missingSidebar, selection, noContent, bitmap }
}
SWIFT
bunx nitro-ui-macos build --release --jobs 3
TRON_OUTPUT="$out" python3 - "$app/Contents/MacOS/TronLab" <<'PY' 2>&1 | tee "$out/launch.log"
import os, pathlib, struct, subprocess, sys
subprocess.run([sys.argv[1]], check=True, timeout=100)
folder = pathlib.Path(os.environ['TRON_OUTPUT'])
def png(name):
    image = (folder / (name+'.png')).read_bytes()
    if not image.startswith(b'\x89PNG\r\n\x1a\n'):
        raise RuntimeError('Invalid PNG for '+name)
    return struct.unpack('>II', image[16:24]), image
light, first = png('light')
dark, second = png('dark')
narrow, _ = png('narrow')
if light != dark or first == second or narrow[0] >= light[0]:
    raise RuntimeError(f'Unexpected appearance or resize results {light} {dark} {narrow}')
PY

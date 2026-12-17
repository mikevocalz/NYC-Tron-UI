// Run from the consuming app. Bun tracks the change in patchedDependencies so
// updating a workspace cannot silently remove the source-list fix.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'

const folder = 'node_modules/nitro-ui-desktop'
const swift = join(folder,'macos/Controls/HybridDesktopSourceList.swift')
const metadata = JSON.parse(readFileSync(join(folder,'package.json'),'utf8'))
if (metadata.version !== '0.0.10') throw new Error('Review the source-list patch for this version of nitro-ui-desktop')
const marker = '  weak var owner: HybridDesktopSourceList?'
const source = readFileSync(swift,'utf8')
if (!source.includes('class TronSourceRow: NSTableRowView')) {
  if (source.split(marker).length !== 2 || source.includes('rowViewForItem')) {
    throw new Error('Unexpected source-list delegate. Review the upstream implementation.')
  }
  const start = 'private final class SourceListDelegateProxy:'
  if (!source.includes(start) || !source.includes("outline.style = .sourceList")) throw new Error('Missing source-list delegate')
  const patched = source.replace('outline.style = .sourceList', `outline.style = .inset
    outline.selectionHighlightStyle = .none`).replace(start,`// Use an opaque system surface under a subtle accent. Vibrant selection
// material can draw black in cached views while the cell uses labelColor.
private final class TronSourceRow: NSTableRowView {
  override var isSelected: Bool {
    didSet { needsDisplay = true }
  }
  override func drawBackground(in dirtyRect: NSRect) {
    super.drawBackground(in: dirtyRect)
    guard isSelected else { return }
    let shape = NSBezierPath(roundedRect: bounds.insetBy(dx: 2, dy: 1), xRadius: 6, yRadius: 6)
    NSColor.textBackgroundColor.withAlphaComponent(1).setFill()
    shape.fill()
    NSColor.controlAccentColor.withAlphaComponent(0.16).setFill()
    shape.fill()
    if NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast {
      NSColor.labelColor.setStroke()
      shape.stroke()
    }
  }
}

` + start).replace(marker,marker + `

  func outlineView(_ outlineView: NSOutlineView, rowViewForItem item: Any) -> NSTableRowView? {
    guard let node = item as? SourceListNode, node.item.isSection != true else { return nil }
    return TronSourceRow()
  }`)
  execFileSync('bun',['patch','nitro-ui-desktop@0.0.10'],{stdio:'inherit'})
  writeFileSync(swift,patched)
  execFileSync('bun',['patch','--commit','nitro-ui-desktop@0.0.10'],{stdio:'inherit'})
}

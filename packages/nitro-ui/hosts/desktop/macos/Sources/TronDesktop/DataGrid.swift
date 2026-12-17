import AppKit

/// Embed this view directly in the host's AppKit view hierarchy.
@MainActor
public final class DataGrid: NSScrollView, NSTableViewDataSource, NSTableViewDelegate {
    public struct Row {
        public let id: String
        public let cells: [String]

        public init(id: String, cells: [String]) {
            self.id = id
            self.cells = cells
        }
    }

    public enum GridError: Error { case invalidColumns, invalidRow, duplicateID }

    public var onSelectionChanged: ((String?) -> Void)?
    public var selectedID: String? {
        let index = table.selectedRow
        return rows.indices.contains(index) ? rows[index].id : nil
    }

    let table = NSTableView()
    private var rows: [Row] = []
    private var applying = false

    public init(label: String, columns: [String]) throws {
        guard !columns.isEmpty, ([label] + columns).allSatisfy({
            !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        }) else { throw GridError.invalidColumns }

        super.init(frame: .zero)
        table.setAccessibilityLabel(label)
        table.allowsEmptySelection = true
        table.allowsMultipleSelection = false
        table.usesAlternatingRowBackgroundColors = true
        table.usesAutomaticRowHeights = true
        for (index, title) in columns.enumerated() {
            let column = NSTableColumn(identifier: .init(String(index)))
            column.title = title
            column.width = max(120, column.headerCell.cellSize.width + 16)
            table.addTableColumn(column)
        }
        table.dataSource = self
        table.delegate = self
        hasHorizontalScroller = true
        hasVerticalScroller = true
        documentView = table
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError() }

    /// Passing a missing ID clears selection. Model updates never send user events.
    public func apply(rows next: [Row], selectedID: String?) throws {
        var ids = Set<String>()
        for row in next {
            guard !row.id.isEmpty, row.cells.count == table.numberOfColumns
            else { throw GridError.invalidRow }
            guard ids.insert(row.id).inserted else { throw GridError.duplicateID }
        }
        applying = true
        defer { applying = false }
        rows = next
        table.reloadData()
        if let id = selectedID, let index = next.firstIndex(where: { $0.id == id }) {
            table.selectRowIndexes(IndexSet(integer: index), byExtendingSelection: false)
        } else {
            table.deselectAll(nil)
        }
    }

    public func numberOfRows(in tableView: NSTableView) -> Int { rows.count }

    public func tableView(_ tableView: NSTableView, viewFor column: NSTableColumn?,
                          row: Int) -> NSView? {
        guard let column, let index = Int(column.identifier.rawValue),
              rows.indices.contains(row), rows[row].cells.indices.contains(index)
        else { return nil }
        let field = tableView.makeView(withIdentifier: column.identifier, owner: self)
            as? NSTextField ?? NSTextField(labelWithString: "")
        field.identifier = column.identifier
        field.stringValue = rows[row].cells[index]
        field.setAccessibilityLabel(column.title)
        field.setAccessibilityValue(field.stringValue)
        return field
    }

    public func tableViewSelectionDidChange(_ notification: Notification) {
        if !applying { onSelectionChanged?(selectedID) }
    }
}

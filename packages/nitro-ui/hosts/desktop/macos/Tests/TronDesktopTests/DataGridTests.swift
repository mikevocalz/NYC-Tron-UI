import AppKit
import XCTest
@testable import TronDesktop

final class DataGridTests: XCTestCase {
    func testReorderDeleteAndUserSelection() async throws {
        try await MainActor.run {
            _ = NSApplication.shared
            let grid = try DataGrid(label: "Files", columns: ["Name", "Owner"])
            let a = DataGrid.Row(id: "a", cells: ["Notes", "Lee"])
            let b = DataGrid.Row(id: "b", cells: ["Plans", "Kai"])
            var changes: [String?] = []
            grid.onSelectionChanged = { changes.append($0) }
            try grid.apply(rows: [a, b], selectedID: "b")
            try grid.apply(rows: [b, a], selectedID: grid.selectedID)
            XCTAssertEqual(grid.table.selectedRow, 0)
            XCTAssertEqual(grid.selectedID, "b")
            grid.table.moveColumn(1, toColumn: 0)
            let view = grid.tableView(grid.table, viewFor: grid.table.tableColumns[0], row: 0)
            let label = try XCTUnwrap(view as? NSTextField)
            XCTAssertEqual(label.accessibilityLabel(), "Owner")
            XCTAssertEqual(label.stringValue, "Kai")
            XCTAssertTrue(changes.isEmpty)
            grid.table.selectRowIndexes(IndexSet(integer: 1), byExtendingSelection: false)
            XCTAssertEqual(changes, ["a"])
            try grid.apply(rows: [b], selectedID: grid.selectedID)
            XCTAssertNil(grid.selectedID)
            XCTAssertEqual(changes.count, 1)
        }
    }

    func testInvalidSnapshotIsAtomic() async throws {
        try await MainActor.run {
            _ = NSApplication.shared
            XCTAssertThrowsError(try DataGrid(label: "Files", columns: []))
            let grid = try DataGrid(label: "Files", columns: ["Name"])
            let row = DataGrid.Row(id: "a", cells: ["Notes"])
            try grid.apply(rows: [row], selectedID: "a")
            XCTAssertThrowsError(try grid.apply(rows: [row, row], selectedID: nil))
            XCTAssertThrowsError(try grid.apply(rows: [.init(id: "b", cells: [])], selectedID: nil))
            XCTAssertEqual(grid.selectedID, "a")
        }
    }
}

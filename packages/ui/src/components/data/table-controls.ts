import type { PaginationState, RowSelectionState } from "@tanstack/react-table";

export function validateServerPage(value: PaginationState, rowCount: number): void {
  if (!Number.isSafeInteger(value.pageIndex) || value.pageIndex < 0 ||
      !Number.isSafeInteger(value.pageSize) || value.pageSize < 1 ||
      !Number.isSafeInteger(rowCount) || rowCount < 0) {
    throw new RangeError("DataTable server pagination requires a nonnegative page index and row count, and a positive page size");
  }
}

export function loadedRowIds<T>(rows: readonly T[], getRowId?: (row: T) => string): string[] {
  if (!getRowId) throw new Error("DataTable selection requires getRowId with stable row IDs");
  const seen = new Set<string>();
  return rows.map(row => {
    const id = getRowId(row);
    if (typeof id !== "string" || !id.trim() || seen.has(id)) {
      throw new Error("DataTable selection requires nonempty row IDs unique across the dataset");
    }
    seen.add(id);
    return id;
  });
}

export function selectedDataTableIds(selection: RowSelectionState): string[] {
  return Object.keys(selection).filter(id => selection[id] === true);
}

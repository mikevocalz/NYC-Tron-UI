import { useMemo, useRef, type ReactNode } from "react";
import {
  createSortedRowModel, flexRender, makeStateUpdater, rowPaginationFeature, rowSelectionFeature, rowSortingFeature, sortFns, tableFeatures,
  useTable, type ColumnDef, type OnChangeFn, type PaginationState, type ReactTable,
  type Row, type RowData, type RowSelectionState, type SortingState,
} from "@tanstack/react-table";
import {
  FlatList, Pressable, ScrollView, Text, View, type ViewProps,
} from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { joinClasses } from "../styles.ts";
import { Checkbox } from "../forms/Checkbox.kit.tsx";
import { dataTableLayout, tableContentWidth, type DataTableLayout } from "./table-layout.ts";
import { loadedRowIds, selectedDataTableIds, validateServerPage } from "./table-controls.ts";

/** TanStack owns row/column logic; NYC-Tron owns actual RN rendering. */
const sortFeatures = tableFeatures({
  rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns,
});
const features = tableFeatures({ ...sortFeatures, rowPaginationFeature, rowSelectionFeature });
export type TronColumnDef<T extends RowData> = ColumnDef<typeof sortFeatures, T, unknown>;

export interface DataTableServerPagination {
  readonly value: PaginationState;
  /** Total records after the app's search and filters, not the loaded page length. */
  readonly rowCount: number;
  readonly onChange: OnChangeFn<PaginationState>;
}
export interface DataTableServerSorting {
  readonly value: SortingState;
  readonly onChange: OnChangeFn<SortingState>;
}
export interface DataTableSelection<T extends RowData> {
  /** Selected ID map; keep it when the loaded page changes. */
  readonly value: RowSelectionState;
  readonly onChange: OnChangeFn<RowSelectionState>;
  readonly canSelect?: (row: T) => boolean;
  readonly getRowLabel?: (row: T) => string;
}
export interface DataTableProps<T extends RowData> extends Omit<ViewProps, "children"> {
  readonly data: readonly T[];
  readonly columns: TronColumnDef<T>[];
  readonly getRowId?: (row: T) => string;
  readonly onRowPress?: (row: T) => void;
  /** Optional measured width. When absent, onLayout tracks THIS host pane. */
  readonly width?: number;
  /** 'cards' is mobile-friendly; 'table' preserves a horizontal column grid. */
  readonly layout?: DataTableLayout;
  readonly cardsBelow?: number;
  readonly minColumnWidth?: number;
  readonly getColumnLabel?: (columnId: string) => string;
  readonly renderCard?: (row: Row<typeof sortFeatures, T>) => ReactNode;
  /** Pass the loaded page as data; the app owns requests and page reset rules. */
  readonly serverPagination?: DataTableServerPagination;
  /** Pass server-sorted data; server-paged tables do not sort the current page locally. */
  readonly serverSorting?: DataTableServerSorting;
  /** Requires getRowId returning stable IDs unique across all pages. */
  readonly selection?: DataTableSelection<T>;
  readonly searchSlot?: ReactNode;
  readonly filterSlot?: ReactNode;
  /** Receives all selected IDs, including off-page IDs. The app owns authorization. */
  readonly renderBulkActions?: (ids: readonly string[]) => ReactNode;
  readonly rowHeight?: number;
  readonly headerHeight?: number;
  readonly maxHeight?: number;
  readonly emptyLabel?: string;
  readonly sortable?: boolean;
  readonly className?: string;
  readonly headerClassName?: string;
  readonly rowClassName?: string;
  readonly cellClassName?: string;
  readonly unstyled?: boolean;
}
type PaneSize = { width: number | null };
const selectionWidth = 48;

function asNativeNode(value: unknown, textClassName?: string): ReactNode {
  if (value === null || value === undefined || typeof value === "boolean") return null;
  return typeof value === "string" || typeof value === "number"
    ? <Text {...{ className: textClassName }}>{value}</Text>
    : value as ReactNode;
}
export function DataTable<T extends RowData>({
  data, columns, getRowId, onRowPress, width, layout = "auto",
  cardsBelow = 620, minColumnWidth = 144, getColumnLabel, renderCard,
  serverPagination, serverSorting, selection, searchSlot, filterSlot, renderBulkActions,
  rowHeight = 44, headerHeight = 44, maxHeight = 640, emptyLabel = "No records",
  sortable = true, className, headerClassName, rowClassName, cellClassName,
  unstyled = false, onLayout, style, ...rest
}: DataTableProps<T>) {
  const sizeStoreRef = useRef<StoreApi<PaneSize> | null>(null);
  if (!sizeStoreRef.current) {
    sizeStoreRef.current = createStore<PaneSize>(() => ({ width: null }));
  }
  const store = sizeStoreRef.current;
  const measuredWidth = useStore(store, s => s.width);
  const availableWidth = width ?? measuredWidth;
  const displayMode = dataTableLayout({ layout, containerWidth: availableWidth, cardsBelow });
  const selectionColumnWidth = selection ? selectionWidth : 0;
  const contentWidth = availableWidth === null ? null : Math.max(0, availableWidth - selectionColumnWidth);
  const columnWidth = tableContentWidth(contentWidth, columns.length, minColumnWidth) + selectionColumnWidth;
  const rowsData = useMemo(() => [...data], [data]);
  const selectable = Boolean(selection);
  const ids = useMemo(() => selectable ? loadedRowIds(rowsData, getRowId) : undefined, [rowsData, getRowId, selectable]);
  if (serverPagination) validateServerPage(serverPagination.value, serverPagination.rowCount);
  const canSort = sortable && (!serverPagination || Boolean(serverSorting));

  // Column callbacks written against the existing sorting-only feature type
  // still run on the same table, with pagination and selection capabilities added.
  const table: ReactTable<typeof features, T> = useTable<typeof features, T>({
    key: "nyc-tron-data-table", features, data: rowsData,
    columns: columns as unknown as ColumnDef<typeof features, T, unknown>[],
    getRowId: ids ? (_row, index) => ids[index]! : getRowId,
    enableSorting: canSort,
    manualSorting: Boolean(serverSorting),
    manualPagination: Boolean(serverPagination),
    autoResetPageIndex: false,
    rowCount: serverPagination?.rowCount,
    enableRowSelection: selection ? row => selection.canSelect?.(row.original) ?? true : false,
    state: {
      ...(serverPagination && { pagination: serverPagination.value }),
      ...(serverSorting && { sorting: serverSorting.value }),
      ...(selection && { rowSelection: selection.value }),
    },
    onSortingChange: updater => {
      if (serverSorting) serverSorting.onChange(updater);
      else makeStateUpdater("sorting", table)(updater);
    },
    onPaginationChange: serverPagination?.onChange,
    onRowSelectionChange: selection?.onChange,
  });
  const rows = table.getRowModel().rows;
  const headers = table.getHeaderGroups().at(-1)?.headers ?? [];
  const headerByColumn = new Map(headers.map(header => [header.column.id, header]));
  const labelFor = (id: string): string => {
    const custom = getColumnLabel?.(id);
    if (custom) return custom;
    const header = headerByColumn.get(id)?.column.columnDef.header;
    return typeof header === "string" && header.trim() ? header : id;
  };

  // RN Text does not inherit color from its parent View; without a token class
  // primitive values render in the platform default (black) on dark surfaces.
  const textClass = !unstyled ? "text-text" : undefined;
  const sortValue = (dir: false | "asc" | "desc") =>
    dir === "asc" ? "sorted ascending" : dir === "desc" ? "sorted descending" : "not sorted";

  const cardRow = (row: (typeof rows)[number]) => {
    if (renderCard) return renderCard(row as unknown as Row<typeof sortFeatures, T>);
    // Not `accessible`: grouping here would replace every field with one
    // "Record <id>" label and hide the values from screen readers.
    return (
      <View
        {...{ className: joinClasses(
          "gap-3 p-4", !unstyled && "rounded-card border border-border bg-surface-raised",
          rowClassName,
        ) }}>
        {row.getAllCells().map(cell => (
          <View key={cell.id} {...{ className: joinClasses("flex-row items-start gap-3", cellClassName) }}>
            <Text style={{ width: "40%", flexShrink: 0, fontWeight: "600" }}
              {...{ className: !unstyled ? "text-text-muted" : undefined }}>
              {labelFor(cell.column.id)}
            </Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              {asNativeNode(flexRender(cell.column.columnDef.cell, cell.getContext()), textClass)}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const sortingControls = canSort ? headers.filter(header =>
    !header.isPlaceholder && header.column.getCanSort()
  ) : [];
  // Use the kit checkbox so the table stays independent of Expo UI while
  // retaining the same keyboard and mixed-state semantics as other controls.
  const checkedControl = (
    label: string, checked: boolean | "mixed", disabled: boolean, change: (next: boolean) => void,
  ) => <Checkbox accessibilityLabel={label} checked={checked === "mixed" ? "indeterminate" : checked}
    disabled={disabled} onCheckedChange={change} unstyled={unstyled}
    rowClassName="justify-center" />;
  const pageSelection = selection ? checkedControl(
    "Select page rows",
    table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? "mixed" : false,
    !rows.some(row => row.getCanSelect()),
    checked => table.toggleAllPageRowsSelected(checked),
  ) : null;
  const selectionCell = (row: (typeof rows)[number]) => selection ? (
    <View style={{ width: selectionWidth, flexShrink: 0, alignItems: "center" }}>
      {checkedControl(`Select ${selection.getRowLabel?.(row.original) || row.id}`,
        row.getIsSelected(), !row.getCanSelect(), checked => row.toggleSelected(checked))}
    </View>
  ) : null;
  const selectedIds = selection ? selectedDataTableIds(selection.value) : [];
  const bulkActions = selectedIds.length ? renderBulkActions?.(selectedIds) : null;
  const toolbar = searchSlot != null || filterSlot != null || pageSelection != null || bulkActions != null;
  const shrinkBody = toolbar || serverPagination ? { flexShrink: 1, minHeight: 0 } : undefined;
  const pageButton = (label: string, disabled: boolean, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      {...{ className: joinClasses("min-h-11 justify-center px-3",
        !unstyled && "rounded-control border border-border focus-visible:ring-2 focus-visible:ring-focus") }}>
      <Text {...{ className: textClass }}>{label}</Text>
    </Pressable>
  );
  const rowSurface = (row: (typeof rows)[number], card: boolean) => {
    const content = (
      <Pressable accessibilityRole={onRowPress ? "button" : undefined}
        accessibilityHint={onRowPress ? "Opens this record" : undefined}
        onPress={onRowPress ? () => onRowPress(row.original) : undefined}
        disabled={!onRowPress}
        {...{ className: card ? undefined : joinClasses(
          "flex-row", !selection && !unstyled && "border-b border-border", !selection && rowClassName,
        ) }}
        style={selection ? { flex: 1, minWidth: 0, minHeight: card ? undefined : rowHeight }
          : card ? undefined : { minHeight: rowHeight }}>
        {card ? cardRow(row) : row.getAllCells().map(cell => (
          <View key={cell.id}
            {...{ className: joinClasses("flex-1 min-w-0 justify-center px-3", cellClassName) }}>
            {asNativeNode(flexRender(cell.column.columnDef.cell, cell.getContext()), textClass)}
          </View>
        ))}
      </Pressable>
    );
    if (!selection) return content;
    return <View style={{ flexDirection: "row", alignItems: "center" }}
      {...{ className: card ? undefined : joinClasses(!unstyled && "border-b border-border", rowClassName) }}>
      {selectionCell(row)}{content}
    </View>;
  };
  const onHostLayout: ViewProps["onLayout"] = event => {
    const next = event.nativeEvent.layout.width;
    if (Number.isFinite(next) && next >= 0 && store.getState().width !== next) {
      store.setState({ width: next });
    }
    onLayout?.(event);
  };

  return (
    <View {...rest}
      onLayout={onHostLayout}
      accessibilityLabel={rest.accessibilityLabel ?? "Data table"}
      {...{ className: joinClasses(
        "w-full min-w-0", !unstyled && "bg-surface-raised", className,
      ) }}
      style={[{ maxHeight }, style]}>
      {toolbar ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {searchSlot}{filterSlot}{pageSelection}{bulkActions}
        </View>
      ) : null}
      {displayMode === "cards" ? (
        <>
          {sortingControls.length > 0 ? (
            <ScrollView horizontal style={{ flexGrow: 0, maxHeight: headerHeight + 12 }}
              contentContainerStyle={{ alignItems: "center", gap: 8, paddingVertical: 6 }}
              accessibilityLabel="Sort records">
              {sortingControls.map(header => {
                const current = header.column.getIsSorted();
                return (
                  <Pressable key={header.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Sort by ${labelFor(header.column.id)}`}
                    accessibilityValue={{ text: sortValue(current) }}
                    onPress={() => header.column.toggleSorting()}
                    {...{ className: joinClasses(
                      "min-h-11 flex-row items-center gap-2 px-3",
                      !unstyled && "rounded-control border border-border bg-surface-sunken focus-visible:ring-2 focus-visible:ring-focus",
                      headerClassName,
                    ) }}>
                    <Text {...{ className: textClass }}>{labelFor(header.column.id)}</Text>
                    {current ? <Text importantForAccessibility="no" accessibilityElementsHidden
                      {...{ className: textClass }}>{current === "asc" ? "↑" : "↓"}</Text> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          <FlatList data={rows} keyExtractor={row => row.id}
            contentContainerStyle={{ gap: 10, paddingVertical: 6 }}
            style={[{ maxHeight: Math.max(0, maxHeight - (sortingControls.length ? headerHeight + 12 : 0)) }, shrinkBody]}
            extraData={selection?.value}
            renderItem={({ item: row }) => rowSurface(row, true)}
            ListEmptyComponent={
              <View style={{ minHeight: rowHeight, justifyContent: "center", paddingHorizontal: 12 }}>
                <Text {...{ className: textClass }}>{emptyLabel}</Text>
              </View>
            }
          />
        </>
      ) : (
        <ScrollView horizontal keyboardShouldPersistTaps="handled" style={shrinkBody}
          accessibilityLabel="Table columns; scroll sideways for more columns">
          <View style={{ width: columnWidth }}>
            {table.getHeaderGroups().map(group => (
              <View key={group.id}
                {...{ className: joinClasses("flex-row", !unstyled && "border-b border-border bg-surface-sunken", headerClassName) }}
                style={{ minHeight: headerHeight }}>
                {selection ? <View aria-hidden style={{ width: selectionWidth, flexShrink: 0 }} /> : null}
                {group.headers.map(header => {
                  const sorting = canSort && header.column.getCanSort();
                  return (
                    <Pressable key={header.id} accessibilityRole={sorting ? "button" : "header"}
                      accessibilityLabel={sorting ? `Sort by ${labelFor(header.column.id)}` : labelFor(header.column.id)}
                      accessibilityValue={sorting ? { text: sortValue(header.column.getIsSorted()) } : undefined}
                      disabled={!sorting}
                      onPress={sorting ? () => header.column.toggleSorting() : undefined}
                      {...{ className: joinClasses("flex-1 min-w-0 justify-center px-3", sorting && !unstyled && "focus-visible:ring-2 focus-visible:ring-focus", cellClassName) }}>
                      {header.isPlaceholder ? null
                        : asNativeNode(flexRender(header.column.columnDef.header, header.getContext()), textClass)}
                      {header.column.getIsSorted() ? <Text importantForAccessibility="no" accessibilityElementsHidden
                        {...{ className: textClass }}>
                        {header.column.getIsSorted() === "asc" ? "↑" : "↓"}
                      </Text> : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <FlatList data={rows} keyExtractor={row => row.id}
              style={{ maxHeight: Math.max(0, maxHeight - headerHeight) }}
              extraData={selection?.value}
              renderItem={({ item: row }) => rowSurface(row, false)}
              ListEmptyComponent={
                <View style={{ minHeight: rowHeight, justifyContent: "center", paddingHorizontal: 12 }}>
                  <Text {...{ className: textClass }}>{emptyLabel}</Text>
                </View>
              }
            />
          </View>
        </ScrollView>
      )}
      {serverPagination ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {pageButton("Previous page", !table.getCanPreviousPage(), () => table.previousPage())}
          <Text accessibilityLiveRegion="polite" aria-live="polite" {...{ className: textClass }}>
            {table.getPageCount() > 0
              ? `Page ${serverPagination.value.pageIndex + 1} of ${table.getPageCount()}`
              : "No pages"}
          </Text>
          {pageButton("Next page", !table.getCanNextPage(), () => table.nextPage())}
        </View>
      ) : null}
    </View>
  );
}

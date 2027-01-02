import { useMemo, useRef, type ReactNode } from "react";
import {
  createSortedRowModel, flexRender, makeStateUpdater, rowPaginationFeature, rowSelectionFeature, rowSortingFeature, sortFns, tableFeatures,
  useTable, type ColumnDef, type OnChangeFn, type PaginationState, type ReactTable,
  type Row, type RowData, type RowSelectionState, type SortingState,
} from "@tanstack/react-table";
import {
  FlatList, Linking, Platform, Pressable, ScrollView, Text, View, type ViewProps,
} from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { joinClasses } from "../styles.ts";
import { Checkbox } from "../forms/Checkbox.kit.tsx";
import { Collapsible } from "../layout/Collapsible.tsx";
import { dataTableLayout, isPriorityColumnVisible, tableContentWidth, type DataTableColumnPriority, type DataTableLayout } from "./table-layout.ts";
export type { DataTableColumnPriority } from "./table-layout.ts";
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
  /** Browser links are anchors. On native an app route uses onRowPress; web navigation stays with its href. */
  readonly getRowHref?: (row: T) => string | undefined;
  /** Names an enabled record link. Defaults to "View record <id>". */
  readonly getRowLinkLabel?: (row: T) => string;
  /** Stable getRowId is required to mark the open row. Separate from bulk selection. */
  readonly currentRowId?: string;
  /** Optional measured width. When absent, onLayout tracks THIS host pane. */
  readonly width?: number;
  /** 'cards' is mobile-friendly; 'table' preserves a horizontal column grid. */
  readonly layout?: DataTableLayout;
  readonly cardsBelow?: number;
  readonly minColumnWidth?: number;
  readonly getColumnLabel?: (columnId: string) => string;
  /** Defaults to 1. In table layout, 2/3/4 appear from 640/760/880 points of measured pane width. */
  readonly getColumnPriority?: (columnId: string) => DataTableColumnPriority;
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
type PaneSize = { width: number | null; expanded: ReadonlySet<string> };
const linkWidth = 144;
const externalHref = /^(?:https?:|mailto:|tel:)/i;
const unsafeHref = /^(?:[a-z][a-z\d+.-]*:|\/\/|\\)/i;
function safeHref(value: string | undefined) {
  const href = value?.trim();
  return href && !/[\x00-\x1f\x7f]/.test(href) && (!unsafeHref.test(href) || externalHref.test(href)) ? href : undefined;
}
const selectionWidth = 48;

function asNativeNode(value: unknown, textClassName?: string): ReactNode {
  if (value === null || value === undefined || typeof value === "boolean") return null;
  return typeof value === "string" || typeof value === "number"
    ? <Text {...{ className: textClassName }}>{value}</Text>
    : value as ReactNode;
}
export function DataTable<T extends RowData>({
  data, columns, getRowId, onRowPress, getRowHref, getRowLinkLabel, currentRowId, width, layout = "auto",
  cardsBelow = 620, minColumnWidth = 144, getColumnLabel, getColumnPriority, renderCard,
  serverPagination, serverSorting, selection, searchSlot, filterSlot, renderBulkActions,
  rowHeight = 44, headerHeight = 44, maxHeight = 640, emptyLabel = "No records",
  sortable = true, className, headerClassName, rowClassName, cellClassName,
  unstyled = false, onLayout, style, ...rest
}: DataTableProps<T>) {
  const sizeStoreRef = useRef<StoreApi<PaneSize> | null>(null);
  if (!sizeStoreRef.current) {
    sizeStoreRef.current = createStore<PaneSize>(() => ({ width: null, expanded: new Set() }));
  }
  const store = sizeStoreRef.current;
  const measuredWidth = useStore(store, s => s.width);
  const expanded = useStore(store, s => s.expanded);
  const availableWidth = width ?? measuredWidth;
  const displayMode = dataTableLayout({ layout, containerWidth: availableWidth, cardsBelow });
  const sideColumnWidth = (selection ? selectionWidth : 0) + (getRowHref ? linkWidth : 0);
  const contentWidth = availableWidth === null ? null : Math.max(0, availableWidth - sideColumnWidth);
  const rowsData = useMemo(() => [...data], [data]);
  const selectable = Boolean(selection);
  const ids = useMemo(() => selectable ? loadedRowIds(rowsData, getRowId) : undefined, [rowsData, getRowId, selectable]);
  if (currentRowId !== undefined && !getRowId) throw new Error("DataTable currentRowId requires getRowId");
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
  const priority = (id: string) => getColumnPriority?.(id) ?? 1;
  const leafColumns = table.getAllLeafColumns();
  const visibleColumns = leafColumns.filter(c => isPriorityColumnVisible(priority(c.id), availableWidth));
  // A narrow, forced table with only secondary fields should never be blank.
  const tableColumns = visibleColumns.length ? visibleColumns : leafColumns.slice(0, 1);
  const visibleIds = new Set(tableColumns.map(c => c.id));
  const columnWidth = tableContentWidth(contentWidth, tableColumns.length, minColumnWidth) + sideColumnWidth;
  const headerGroups = table.getHeaderGroups();
  const headers = headerGroups.at(-1)?.headers ?? [];
  type TableHeader = (typeof headers)[number];
  const visibleSpan = (header: TableHeader): number => header.subHeaders.length
    ? header.subHeaders.reduce((sum, child) => sum + visibleSpan(child), 0)
    : Number(visibleIds.has(header.column.id));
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
  // Native reads the sort order as the button's value. ARIA gives a button no
  // value (React Native Web 0.22 writes aria-valuetext, which a button may not
  // carry), so web gives the order as the button's description.
  const sortState = (dir: false | "asc" | "desc") => Platform.OS === "web"
    ? { "aria-description": sortValue(dir) }
    : { accessibilityValue: { text: sortValue(dir) } };

  type TableRow = (typeof rows)[number];
  const viewLabel = (row: TableRow) => getRowLinkLabel?.(row.original) ?? `View record ${row.id}`;
  const cardRow = (row: TableRow) => {
    if (renderCard) return renderCard(row as unknown as Row<typeof sortFeatures, T>);
    const fields = row.getAllCells();
    const detailFields = fields.filter(cell => priority(cell.column.id) > 2);
    const mainFields = fields.filter(cell => priority(cell.column.id) <= 2);
    // A reasonable summary still exists when the app marks every field as detail.
    const summary = mainFields.length ? mainFields : fields.slice(0, 1);
    const details = detailFields.filter(cell => !summary.includes(cell));
    const renderField = (cell: (typeof fields)[number]) => (
      <View key={cell.id} {...{ className: joinClasses("flex-row items-start gap-3", cellClassName) }}>
        <Text style={{ width: "40%", flexShrink: 0, fontWeight: "600" }}
          {...{ className: !unstyled ? "text-text-muted" : undefined }}>{labelFor(cell.column.id)}</Text>
        <View style={{ flex: 1, minWidth: 0 }}>
          {asNativeNode(flexRender(cell.column.columnDef.cell, cell.getContext()), textClass)}
        </View>
      </View>
    );
    // Never merge or hide record values in a single row accessibility label.
    return <View {...{ className: joinClasses("gap-3 p-4", !unstyled && "rounded-card border border-border bg-surface-raised", rowClassName) }}>
      {summary.map(renderField)}
      {details.length > 0 ? <Collapsible
        label={`Details: ${getRowLinkLabel?.(row.original) ?? row.id}`}
        open={expanded.has(row.id)}
        onOpenChange={open => store.setState(state => {
          const next = new Set(state.expanded);
          if (open) next.add(row.id);
          else next.delete(row.id);
          return { expanded: next };
        })}>{details.map(renderField)}</Collapsible> : null}
    </View>;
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
  const rowSurface = (row: TableRow, card: boolean) => {
    const href = safeHref(getRowHref?.(row.original));
    const separateAction = !!getRowHref || (card && !!getColumnPriority && !renderCard);
    const pressRow = !!onRowPress && !separateAction;
    const web = Platform.OS === "web";
    const nativeLink = !web && href !== undefined ? onRowPress
      ? () => onRowPress(row.original)
      : externalHref.test(href) ? () => { void Linking.openURL(href).catch(() => {}); } : undefined
      : undefined;
    const current = row.id === currentRowId;
    const action = href && (web || nativeLink)
      ? <Pressable role="link" aria-label={viewLabel(row)}
          {...(web ? { href, "aria-current": current ? "page" : undefined } : { onPress: nativeLink, accessibilityState: { selected: current } })}
          {...{ className: joinClasses("min-h-11 justify-center px-3", !unstyled && "focus-visible:ring-2 focus-visible:ring-focus") }}>
          <Text {...{ className: joinClasses(textClass, "underline") }}>{viewLabel(row)}</Text>
        </Pressable>
      : separateAction && onRowPress
        ? pageButton(viewLabel(row), false, () => onRowPress(row.original))
        : null;
    const hasOuter = !!selection || separateAction;
    const Content = pressRow ? Pressable : View;
    const content = (
      <Content {...(pressRow ? {
        accessibilityRole: "button" as const, accessibilityHint: "Opens this record",
        onPress: () => onRowPress?.(row.original),
      } : {})}
        {...{ className: card ? undefined : joinClasses("flex-row", !hasOuter && !unstyled && "border-b border-border", !hasOuter && rowClassName) }}
        style={hasOuter ? { flex: card && separateAction ? undefined : 1, minWidth: 0, minHeight: card ? undefined : rowHeight }
          : card ? undefined : { minHeight: rowHeight }}>
        {card ? cardRow(row) : row.getAllCells().filter(cell => visibleIds.has(cell.column.id)).map(cell => (
          <View key={cell.id}
            {...{ className: joinClasses("flex-1 min-w-0 justify-center px-3", cellClassName) }}>
            {asNativeNode(flexRender(cell.column.columnDef.cell, cell.getContext()), textClass)}
          </View>
        ))}
      </Content>
    );
    if (!hasOuter) return content;
    return <View style={{ flexDirection: "row", alignItems: "center" }}
      {...{ className: card ? undefined : joinClasses(!unstyled && "border-b border-border", rowClassName) }}>
      {selectionCell(row)}
      {card && separateAction ? <View style={{ flex: 1, minWidth: 0 }}>{content}{action}</View> : content}
      {!card && getRowHref ? <View style={{ width: linkWidth, flexShrink: 0 }}>{action}</View> : null}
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
                    {...sortState(current)}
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
            extraData={{ selection: selection?.value, expanded, currentRowId }}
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
            {headerGroups.map(group => (
              <View key={group.id}
                {...{ className: joinClasses("flex-row", !unstyled && "border-b border-border bg-surface-sunken", headerClassName) }}
                style={{ minHeight: headerHeight }}>
                {selection ? <View aria-hidden style={{ width: selectionWidth, flexShrink: 0 }} /> : null}
                {group.headers.filter(header => visibleSpan(header) > 0).map(header => {
                  const sorting = !header.isPlaceholder && canSort && header.column.getCanSort();
                  return (
                    <Pressable key={header.id} accessibilityRole={sorting ? "button" : "header"}
                      accessibilityLabel={sorting ? `Sort by ${labelFor(header.column.id)}` : labelFor(header.column.id)}
                      {...(sorting ? sortState(header.column.getIsSorted()) : {})}
                      disabled={!sorting}
                      style={{ flexGrow: visibleSpan(header), flexBasis: 0 }}
                      aria-hidden={header.isPlaceholder || undefined}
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
                {getRowHref ? <View aria-hidden style={{ width: linkWidth, flexShrink: 0 }} /> : null}
              </View>
            ))}
            <FlatList data={rows} keyExtractor={row => row.id}
              style={{ maxHeight: Math.max(0, maxHeight - headerHeight) }}
              extraData={{ selection: selection?.value, availableWidth, currentRowId }}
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

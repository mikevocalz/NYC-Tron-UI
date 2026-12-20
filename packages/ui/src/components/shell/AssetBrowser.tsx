import { useLayoutEffect, useMemo, useRef, type ComponentRef, type ReactNode } from "react";
import { FlatList, Image, I18nManager, Platform, Pressable, Text, View, type ViewProps } from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { Button } from "../Button.tsx";
import { Select } from "../Select.tsx";
import { ErrorMessage } from "../feedback/ErrorMessage.tsx";
import { InspectorSearch } from "./InspectorSearch.tsx";
import { arrowStep, nodeIsRTL, shellKey } from "./shell-keys.ts";
import { useOwnedAction } from "./useOwnedAction.ts";
import { joinClasses } from "../styles.ts";
import { assetTree, filterAssets, selectAsset, formatAssetBytes, assetDisplayName, type AssetEntry, type AssetLocation, type AssetRequest, type AssetSort } from "./asset-browser-model.ts";
export type { AssetEntry, AssetLocation, AssetRequest, AssetSort } from "./asset-browser-model.ts";

export interface AssetBrowserProps extends Omit<ViewProps, "children"> {
  readonly locationId: string;
  readonly revision: string;
  readonly entries: readonly AssetEntry[];
  /** Expand folders inline using AssetEntry.parentId. Search shows flat matches across all levels. */
  readonly tree?: {
    readonly expandedIds: readonly string[];
    readonly onExpandedIdsChange: (ids: readonly string[]) => void;
  };
  readonly path: readonly AssetLocation[];
  readonly selectedIds: readonly string[];
  readonly selectionMode?: "single" | "multiple";
  readonly onSelectionChange: (ids: readonly string[]) => void;
  readonly onOpen: (request: AssetRequest, signal: AbortSignal) => void | Promise<void>;
  readonly onNavigate: (locationId: string, signal: AbortSignal) => void | Promise<void>;
  readonly loading?: boolean;
  readonly error?: string;
  /** A fixed viewport in points, or the available height of a bounded parent. */
  readonly height?: number | "fill";
  /** Content that scrolls before the asset location, search and sort controls. */
  readonly header?: ReactNode;
  /** Content that scrolls after the asset actions and error message. */
  readonly footer?: ReactNode;
  /** App-owned loading, error or empty content when the filtered list is empty. */
  readonly emptyState?: ReactNode;
  readonly className?: string;
  readonly unstyled?: boolean;
}

/** Paged, controlled asset list. The app owns filesystem/catalog access and selection. */
export function AssetBrowser({ locationId, revision, entries, tree, path, selectedIds, selectionMode = "single", onSelectionChange,
  onOpen, onNavigate, loading = false, error, height = 360, header: before, footer: after, emptyState,
  className, unstyled = false, style, ...rest }: AssetBrowserProps) {
  const multipleSelection = selectionMode === "multiple";
  if (selectionMode === "single" && selectedIds.length > 1) throw new TypeError("A single-selection asset browser accepts at most one selected ID");
  if (new Set(path.map(item => item.id)).size !== path.length || path.some(item => !item.id || !item.label.trim())) throw new TypeError("Asset locations need distinct IDs and labels");
  if (height !== "fill" && (!Number.isFinite(height) || height < 44)) throw new RangeError("Asset height must be at least 44");
  if (new Set(selectedIds).size !== selectedIds.length || selectedIds.some(id => !id)) throw new TypeError("Selected asset IDs must be distinct and nonempty");
  const local = useRef<StoreApi<{ query: string; sort: AssetSort; anchor: string | null; focused: string | null; headerHeight: number }> | null>(null);
  local.current ??= createStore(() => ({ query: "", sort: "name" as AssetSort, anchor: null as string | null, focused: null as string | null, headerHeight: 0 }));
  const state = useStore(local.current, value => value);
  const expandedIds = tree?.expandedIds;
  const hierarchy = useMemo(() => expandedIds && !state.query.trim()
    ? assetTree(entries, expandedIds, state.sort) : null, [entries, expandedIds, state.query, state.sort]);
  const visible = useMemo(() => hierarchy?.visible ?? filterAssets(entries, state.query, state.sort),
    [hierarchy, entries, state.query, state.sort]);
  const action = useOwnedAction(JSON.stringify([locationId, revision]));
  const list = useRef<FlatList<AssetEntry>>(null);
  const rows = useRef(new Map<string, ComponentRef<typeof Pressable>>());
  const focusRequest = useRef<string | null>(null);
  useLayoutEffect(() => {
    focusRequest.current = null;
    local.current!.setState({ anchor: null, focused: null });
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [locationId]);
  const busy = loading || action.pending !== null;
  const active = hierarchy && state.focused && hierarchy.info.has(state.focused) ? state.focused
    : selectedIds.find(id => hierarchy ? hierarchy.info.has(id) : visible.some(entry => entry.id === id)) ?? visible[0]?.id;
  const focusRow = (index: number) => {
    const entry = visible[index];
    if (!entry) return;
    if (hierarchy) local.current!.setState({ focused: entry.id });
    focusRequest.current = entry.id;
    const node = rows.current.get(entry.id);
    if (node) { node.focus?.(); focusRequest.current = null; }
    else list.current?.scrollToIndex({ index, animated: false });
  };
  const toggle = (id: string) => {
    const expanded = hierarchy?.info.get(id)?.expanded;
    if (busy || !tree || expanded === undefined) return;
    local.current!.setState({ focused: id });
    tree.onExpandedIdsChange(expanded ? tree.expandedIds.filter(value => value !== id) : [...tree.expandedIds, id]);
  };
  const selected = new Set(selectedIds);
  const styled = !unstyled;
  const open = (entry: AssetEntry) => {
    if (!busy) void action.run(`open:${entry.id}`, signal => onOpen({ locationId, expectedRevision: revision, entry }, signal));
  };
  const choose = (id: string, modifiers: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {}) => {
    if (busy) return;
    const mode = selectionMode === "single" ? "replace" : modifiers.shiftKey ? "range"
      : Platform.OS !== "web" || modifiers.ctrlKey || modifiers.metaKey ? "toggle" : "replace";
    onSelectionChange(selectAsset(visible, selectedIds, id, mode, state.anchor));
    if (mode !== "range") local.current!.setState({ anchor: id });
  };
  const key = (event: unknown, entry: AssetEntry, index: number) => {
    const k = shellKey(event);
    if (busy) return;
    if (hierarchy) {
      const expanded = hierarchy.info.get(entry.id)?.expanded;
      const step = arrowStep(k.key, "horizontal", Platform.OS === "web" ? nodeIsRTL(k.target) : I18nManager.isRTL);
      if (step !== null) {
        k.preventDefault();
        if (step === 1 && expanded) focusRow(index + 1);
        else if (step === 1 && expanded === false || step === -1 && expanded) toggle(entry.id);
        else if (step === -1 && entry.parentId) focusRow(visible.findIndex(row => row.id === entry.parentId));
        return;
      }
      if (k.key === "Enter" && expanded !== undefined) { k.preventDefault(); toggle(entry.id); return; }
    }
    if (k.key === "Enter") { k.preventDefault(); open(entry); return; }
    if (k.key === " ") { k.preventDefault(); choose(entry.id, k); return; }
    if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === "a" && selectionMode === "multiple") {
      k.preventDefault(); onSelectionChange(visible.map(item => item.id)); return;
    }
    const next = k.key === "ArrowDown" ? Math.min(visible.length - 1, index + 1) : k.key === "ArrowUp" ? Math.max(0, index - 1)
      : k.key === "Home" ? 0 : k.key === "End" ? visible.length - 1 : null;
    if (next === null || !visible[next]) return;
    k.preventDefault();
    if (!hierarchy || k.shiftKey) choose(visible[next]!.id, k);
    focusRow(next);
  };
  const header = <View style={{ gap: 8 }} onLayout={event => {
    const height = Math.ceil(event.nativeEvent.layout.height);
    if (Number.isFinite(height) && height !== local.current!.getState().headerHeight) local.current!.setState({ headerHeight: height });
  }}>
    {before}
    <View accessibilityRole="toolbar" accessibilityLabel="Asset location" style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
      {path.map(item => <Button key={item.id} title={item.label} disabled={busy || item.id === locationId} unstyled={unstyled}
        onPress={() => { void action.run(`navigate:${item.id}`, signal => onNavigate(item.id, signal)); }}/>) }
    </View>
    <InspectorSearch maxLength={256} query={state.query} onQueryChange={query => local.current!.setState({ query })} label="Search assets" summary={`${visible.length} assets; ${selectedIds.length} selected`} unstyled={unstyled}/>
    <Select label="Sort assets" value={state.sort} options={[{ value: "name", label: "Name" }, { value: "modified", label: "Newest" }, { value: "size", label: "Largest" }]}
      onValueChange={sort => local.current!.setState({ sort: sort as AssetSort })} disabled={busy} unstyled={unstyled}/>
  </View>;
  const footer = <View style={{ gap: 8 }}>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Button title="Open selected asset" disabled={busy || selectedIds.length !== 1 || !entries.some(entry => entry.id === selectedIds[0])}
        onPress={() => { const entry = entries.find(item => item.id === selectedIds[0]); if (entry) open(entry); }} unstyled={unstyled}/>
      {action.pending ? <Button title="Cancel asset request" onPress={action.cancel} unstyled={unstyled}/> : null}
    </View>
    <ErrorMessage {...(error || action.error ? { message: error || action.error! } : {})} unstyled={unstyled}/>
    {after}
  </View>;
  return <View {...rest} style={height === "fill" ? [{ flex: 1, minHeight: 0, minWidth: 0 }, style] : style} {...{ className: joinClasses(className) }}>
    <FlatList ref={list} data={visible} keyExtractor={entry => entry.id} initialNumToRender={12} windowSize={5}
      style={height === "fill" ? { flex: 1, minHeight: 0 } : { height }}
      {...(height === "fill" ? { keyboardShouldPersistTaps: "handled" as const } : {})}
      {...(hierarchy && Platform.OS === "web" ? { role: "tree" as const, "aria-multiselectable": multipleSelection } : {})}
      accessibilityLabel="Assets" ListHeaderComponent={header} ListFooterComponent={footer}
      onScrollToIndexFailed={info => list.current?.scrollToOffset({ offset: state.headerHeight + info.averageItemLength * info.index, animated: false })}
      ListEmptyComponent={emptyState === undefined ? <Text {...{ className: joinClasses(styled && "text-text-muted") }}>{loading ? "Loading assets…" : state.query ? "No assets match" : "This location is empty"}</Text> : <>{emptyState}</>}
      renderItem={({ item, index }) => {
        const branch = hierarchy?.info.get(item.id);
        const expanded = branch?.expanded;
        const expansion = expanded ? "Collapse folder" : "Expand folder";
        const row = <Pressable ref={node => {
        if (node) { rows.current.set(item.id, node); if (focusRequest.current === item.id) { (node as unknown as { focus?: () => void }).focus?.(); focusRequest.current = null; } }
        else rows.current.delete(item.id);
      }} accessibilityRole={branch ? "button" : multipleSelection ? "checkbox" : "radio"} accessibilityLabel={`${assetDisplayName(item.name)}, ${item.kind}${item.byteLength !== undefined ? `, ${formatAssetBytes(item.byteLength)}` : ""}`}
        {...(branch ? {
          ...(Platform.OS === "web" ? { role: "treeitem" as const, "aria-level": branch.level,
            "aria-posinset": branch.position, "aria-setsize": branch.count } : {}),
          "aria-selected": selected.has(item.id), "aria-expanded": expanded,
          accessibilityState: { selected: selected.has(item.id), disabled: busy, expanded },
          onFocus: () => local.current!.setState({ focused: item.id }),
        } : { "aria-checked": selected.has(item.id), accessibilityState: { checked: selected.has(item.id), disabled: busy } })}
        aria-disabled={busy || undefined} disabled={busy}
        {...{ tabIndex: item.id === active ? 0 : -1, onKeyDown: (event: unknown) => key(event, item, index), className: joinClasses(styled && "border-b border-border focus-visible:ring-2 focus-visible:ring-focus") }}
        onPress={event => choose(item.id, event.nativeEvent as { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean })}
        accessibilityActions={[{ name: "activate", label: "Select asset" }, { name: "open", label: `Open ${item.name}` },
          ...(expanded === undefined ? [] : [{ name: "toggle", label: expansion }])]}
        onAccessibilityAction={event => { if (event.nativeEvent.actionName === "toggle") toggle(item.id); else if (event.nativeEvent.actionName === "open") open(item); else if (event.nativeEvent.actionName === "activate") choose(item.id); }}
        style={{ ...(branch ? { flex: 1, minWidth: 0 } : {}), minHeight: 64, padding: 10, flexDirection: "row", gap: 10, alignItems: "center" }}>
        {item.thumbnailUri ? <Image source={{ uri: item.thumbnailUri }} style={{ width: 40, height: 40 }} accessibilityIgnoresInvertColors/> : null}
        <View style={{ flex: 1, minWidth: 0 }}><Text {...{ className: joinClasses(styled && "text-text") }}>{assetDisplayName(item.name)}</Text>
          <Text {...{ className: joinClasses(styled && "text-text-muted text-sm") }}>{item.kind === "folder" ? "Folder" : item.mediaType ?? "File"}</Text></View>
        {selected.has(item.id) ? <Text accessibilityElementsHidden importantForAccessibility="no" {...{ className: joinClasses(styled && "text-text") }}>✓</Text> : null}
      </Pressable>;
        if (!branch) return row;
        return <View style={{ flexDirection: "row", alignItems: "center", paddingStart: Math.min(branch.level - 1, 5) * 12 }}>
          {expanded === undefined ? <View style={{ width: 44 }}/> : (
            <Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={expansion + " " + item.name}
              accessibilityState={{ expanded, disabled: busy }} tabIndex={-1}
              onPress={() => { focusRow(index); toggle(item.id); }}
              style={{ width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
              <Text {...{ className: joinClasses(styled && "text-lg text-text") }}>{expanded ? "−" : "+"}</Text>
            </Pressable>
          )}
          {row}
        </View>;
      }}/>
  </View>;
}

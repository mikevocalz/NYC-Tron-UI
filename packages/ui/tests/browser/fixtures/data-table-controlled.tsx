import { createRoot } from "react-dom/client";
import { Pressable, Text, TextInput, View } from "react-native";
import { create } from "zustand";
import {
  DataTable, type DataTableServerPagination, type DataTableServerSorting,
  type DataTableSelection, type TronColumnDef,
} from "@nyc-tron/ui/components/data/DataTable";

type Task = { id: string; name: string; blocked?: boolean };
type Pagination = DataTableServerPagination["value"];
type Sorting = DataTableServerSorting["value"];
type Selection = DataTableSelection<Task>["value"];
const params = new URLSearchParams(location.search);
const mode = params.get("mode");
const width = mode === "cards" ? 360 : 900;
const pageOne: Task[] = [{ id: "b", name: "Beta" }, { id: "a", name: "Alpha" }];
const pageTwo: Task[] = [{ id: "g", name: "Gamma" }, { id: "d", name: "Delta", blocked: true }];
const columns: TronColumnDef<Task>[] = [
  { accessorKey: "name", header: "Task", cell: ({ getValue }) => String(getValue()) },
];
const getRowId = (row: Task) => row.id;
const apply = <T,>(update: T | ((current: T) => T), current: T) =>
  typeof update === "function" ? (update as (current: T) => T)(current) : update;
const useOwner = create<{
  pagination: Pagination; sorting: Sorting; selected: Selection;
  query: string; filter: boolean; pressed: string; requested: string;
}>(() => ({
  pagination: { pageIndex: 0, pageSize: 2 }, sorting: [], selected: {},
  query: "", filter: false, pressed: "", requested: "",
}));

function Fixture() {
  const state = useOwner();
  const server = mode !== "legacy";
  const accept = mode !== "frozen";
  return (<View style={{ width, alignSelf: "flex-start" }}>
    <Text testID="sort-state">{JSON.stringify(state.sorting)}</Text>
    <Text testID="row-opened">{state.pressed || "none"}</Text>
    <Text testID="requested">{state.requested || "none"}</Text>
    <Text testID="filter-state">{state.filter ? "on" : "off"}</Text>
    <DataTable<Task>
      data={state.pagination.pageIndex === 0 ? pageOne : pageTwo}
      columns={columns} width={width} getRowId={getRowId}
      onRowPress={row => useOwner.setState({ pressed: row.id })}
      serverPagination={server ? {
        value: state.pagination, rowCount: 4,
        onChange: update => useOwner.setState(previous => {
          const next = apply(update, previous.pagination);
          return { requested: "page " + next.pageIndex, ...(accept ? { pagination: next } : {}) };
        }),
      } : undefined}
      serverSorting={server && mode !== "paged-only" ? {
        value: state.sorting,
        onChange: update => useOwner.setState(previous => ({
          requested: "sort", ...(accept ? { sorting: apply(update, previous.sorting) } : {}),
        })),
      } : undefined}
      selection={server ? {
        value: state.selected, canSelect: row => !row.blocked,
        getRowLabel: row => row.name,
        onChange: update => useOwner.setState(previous => ({
          requested: "select", ...(accept ? { selected: apply(update, previous.selected) } : {}),
        })),
      } : undefined}
      searchSlot={server ? <TextInput accessibilityLabel="Search tasks" value={state.query}
        onChangeText={query => useOwner.setState({ query })} /> : undefined}
      filterSlot={server ? <Pressable accessibilityRole="button" accessibilityLabel="Filter tasks"
        onPress={() => useOwner.setState(previous => ({ filter: !previous.filter }))}><Text>Filter</Text></Pressable> : undefined}
      renderBulkActions={server ? ids => <Text testID="bulk-ids">{[...ids].sort().join(",")}</Text> : undefined}
    />
  </View>);
}
createRoot(document.getElementById("root")!).render(<Fixture />);

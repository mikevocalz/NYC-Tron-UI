// Every catalog row that no other rendered page imports, through its public
// specifier. Each entry renders inside its own error boundary and reports
// data-status="rendered" or "failed", so one throwing component cannot hide
// the others. Values are app-owned and live in one zustand store.
import { Component, type ReactNode } from "react";
import { AppRegistry, Pressable, ScrollView, Text, View } from "react-native";
import { create } from "zustand";
import { Card as RootCard, NavigationShell as RootShell, RailLayout as RootRailLayout } from "@nyc-tron/ui";
import { Card } from "@nyc-tron/ui/components/Card";
import { FieldGroup, FieldSection } from "@nyc-tron/ui/components/FieldGroup";
import { NavigationRail, NavigationShell, RailLayout } from "@nyc-tron/ui/components/NavigationRail";
import { TreeGrid } from "@nyc-tron/ui/components/data/TreeGrid";
import { Scheduler } from "@nyc-tron/ui/components/data/Scheduler";
import { ProgressBar } from "@nyc-tron/ui/components/feedback/ProgressBar";
import { Spinner } from "@nyc-tron/ui/components/feedback/Spinner";
import { Toast, ToastProvider, ToastViewport, useToast } from "@nyc-tron/ui/components/feedback/Toast";
import { Checkbox } from "@nyc-tron/ui/components/forms/Checkbox";
import { Field, HelperText, Label } from "@nyc-tron/ui/components/forms/Field";
import { Radio, RadioGroup, RadioGroupItem } from "@nyc-tron/ui/components/forms/Radio";
import { SettingSwitch } from "@nyc-tron/ui/components/forms/SettingSwitch";
import { Switch } from "@nyc-tron/ui/components/forms/Switch";
import { Textarea } from "@nyc-tron/ui/components/forms/Textarea";
import { GestureHandlerDrag } from "@nyc-tron/ui/components/gestures/GestureHandlerDrag";
import { PanResponderDrag } from "@nyc-tron/ui/components/gestures/PanResponderDrag";
import { CanvasGestureRelations } from "@nyc-tron/ui/components/gestures/canvas-gesture-relations";
import { EditorInteractionScope } from "@nyc-tron/ui/components/gestures/editor-interaction-scope";
import { Article, Aside, Input } from "@nyc-tron/ui/components/html";
import { AdaptiveColumn, AdaptiveColumns } from "@nyc-tron/ui/components/layout/AdaptiveColumns";
import { ContentFrame } from "@nyc-tron/ui/components/layout/ContentFrame";
import { CollapsibleDrawer } from "@nyc-tron/ui/components/navigation/CollapsibleDrawer";
import { AlertDialog } from "@nyc-tron/ui/components/overlays/AlertDialog";
import { AnchoredPopover } from "@nyc-tron/ui/components/overlays/AnchoredPopover";
import { CommandPopover } from "@nyc-tron/ui/components/overlays/CommandPopover";
import { Dialog } from "@nyc-tron/ui/components/overlays/Dialog";
import { Portal, PortalHost, PortalProvider } from "@nyc-tron/ui/components/overlays/Portal";
import { Sheet } from "@nyc-tron/ui/components/overlays/Sheet";
import { AssetBrowser } from "@nyc-tron/ui/components/shell/AssetBrowser";
import { FindReplaceContent } from "@nyc-tron/ui/components/shell/FindReplaceContent";
import { FocusScope, createFocusScope, useFocusItem } from "@nyc-tron/ui/components/shell/FocusScope";
import { FindReplacePopover } from "@nyc-tron/ui/components/shell/FindReplacePopover";
import { HistoryPanel } from "@nyc-tron/ui/components/shell/HistoryPanel";
import { InspectorSearch } from "@nyc-tron/ui/components/shell/InspectorSearch";
import { MenuButton } from "@nyc-tron/ui/components/shell/MenuButton";
import { NumericScrubField } from "@nyc-tron/ui/components/shell/NumericScrubField";
import { ToastAndProgress } from "@nyc-tron/ui/components/shell/ToastAndProgress";
import { InspectorPanelContext, InspectorSectionContext } from "@nyc-tron/ui/components/shell/inspector-context";
import { TronThemeProvider } from "@nyc-tron/ui/components/theme/TronThemeProvider";
import { Button } from "@nyc-tron/ui/components/Button";
import { NativeDropdown as RootNativeDropdown } from "@nyc-tron/expo-controls";
import { NativeDropdown } from "@nyc-tron/expo-controls/NativeDropdown";
import { ContextMenu, NativeContextMenu as AliasNativeContextMenu } from "@nyc-tron/expo-controls/ContextMenu";
import { NativeContextMenu } from "@nyc-tron/expo-controls/NativeContextMenu";
import { FindReplacePopover as ExpoFindReplacePopover } from "@nyc-tron/expo-controls/FindReplacePopover";
import { NativeActionMenu } from "@nyc-tron/expo-controls/NativeActionMenu";
import { NativePopover } from "@nyc-tron/expo-controls/NativePopover";
import { NativeSliderField } from "@nyc-tron/expo-controls/NativeSliderField";
import { NativeSplitButton } from "@nyc-tron/expo-controls/NativeSplitButton";
import { Tooltip } from "@nyc-tron/expo-controls/Tooltip";
import { ForgeIcon as NativeForgeIcon, ForgeIconButton as NativeForgeIconButton, TronIcon as NativeTronIcon, TronIconButton as NativeTronIconButton } from "@nyc-tron/icons/native";
import { ForgeIcon, ForgeIconButton, TronIcon, TronIconButton } from "@nyc-tron/icons/web";
import { NativeChart as RootNativeChart, chartColorsFromTheme } from "@nyc-tron/native-charts";
import { NativeChart } from "@nyc-tron/native-charts/NativeChart";
import { ArcKnob as RootArcKnob, DisplayP3DiscLayer as RootDisc, XYPad as RootXYPad } from "@nyc-tron/native-controls";
import { ArcKnob } from "@nyc-tron/native-controls/ArcKnob";
import { DisplayP3DiscLayer } from "@nyc-tron/native-controls/DisplayP3DiscLayer";
import { NativePointerInput } from "@nyc-tron/native-controls/NativePointerInput";
import { NativeVideoPlayer } from "@nyc-tron/native-controls/NativeVideoPlayer";
import { XYPad } from "@nyc-tron/native-controls/XYPad";
import { NativeNavigationRail } from "@nyc-tron/native-navigation/NativeNavigationRail";
import { AdaptivePaneHost as RootPaneHost } from "@nyc-tron/panes";
import { AdaptivePaneHost } from "@nyc-tron/panes/AdaptivePaneHost";
import { SafeAreaFoldableLayout } from "@nyc-tron/panes/SafeAreaFoldableLayout";
import { ReservedRegionsOverride as RootRegions } from "@nyc-tron/reserved-regions";
import { ReservedRegionsOverride } from "@nyc-tron/reserved-regions/ReservedRegionsOverride";
import { tronDarkTheme, tronLightTheme } from "@nyc-tron/core/presets/tron";
import { createStore } from "zustand/vanilla";

const noop = () => {};
const useCatalog = create(() => ({
  checked: false, on: false, setting: false, size: "m", note: "", query: "", knob: 40, xy: { x: 0.5, y: 0.5 }, slider: 30,
  rail: "library", drawer: "inbox", drawerOpen: true, alert: false, dialog: false, sheet: false, popover: false, nativePopover: false,
  findOpen: false, expoFindOpen: false, commands: false, dropdown: "one", selected: [] as string[], cursor: 1, events: [] as string[],
}));
const log = (event: string) => useCatalog.setState(s => ({ events: [...s.events.slice(-9), event] }));
const registry = createStore(() => ({ rows: {} }));
const REGION = [{ x: 0, y: 0, width: 4000, height: 8000 }];
const series = [{ id: "a", label: "Visits", points: [{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 4 }] }];
// Charts take resolved colors; derive them from the active app theme.
const chartColors = chartColorsFromTheme((new URLSearchParams(location.search).get("theme") === "dark" ? tronDarkTheme : tronLightTheme).colors);
const fold = [{ kind: "division" as const, x: 400, y: 0, width: 0, height: 600, margins: { top: 0, left: 0, bottom: 0, right: 0 }, active: true }];
const schedulerDay = {
  dayStart: new Date("2026-12-23T12:00:00Z"),
  timeZone: "UTC",
  startHour: 9,
  endHour: 17,
  resources: [{ id: "studio", label: "Studio" }],
  events: [{
    id: "session",
    resourceId: "studio",
    title: "Design review",
    start: new Date("2026-12-23T14:00:00Z"),
    end: new Date("2026-12-23T15:00:00Z"),
  }],
};

// One scope for the catalog's FocusScope entry; arrow keys move between its
// two items and Enter activates the focused one.
const focusScope = createFocusScope({ onBack: () => log("scope back") });
function ScopeItem({ id, label }: { id: string; label: string }) {
  const { ringClassName, ref } = useFocusItem({ id, onActivate: () => log(`scope ${id}`) });
  return <Pressable ref={ref as never} accessibilityRole="button" onPress={() => log(`scope ${id}`)}
    {...{ className: `rounded-control border border-border px-3 py-2 ${ringClassName}` }}>
    <Text {...{ className: "text-text" }}>{label}</Text>
  </Pressable>;
}

// `?only=<id>` renders a single entry, for isolating a failure.
const ONLY = new URLSearchParams(location.search).get("only");
class Entry extends Component<{ id: string; children: ReactNode }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(error: unknown) { return { error: String((error as Error)?.message ?? error) }; }
  render() {
    if (ONLY && ONLY !== this.props.id) return null;
    return <View testID={`cat-${this.props.id}`} dataSet={{ status: this.state.error ? "failed" : "rendered", entry: this.props.id }}
      style={{ gap: 6, paddingVertical: 8 }} {...{ className: "border-b border-border" }}>
      <Text role="heading" aria-level={3} {...{ className: "text-sm font-semibold text-text-muted" }}>{this.props.id}</Text>
      {this.state.error ? <Text testID={`cat-${this.props.id}-error`} {...{ className: "text-danger" }}>{this.state.error}</Text> : this.props.children}
    </View>;
  }
}

function ToastTrigger() {
  const toast = useToast();
  return <Button title="Show toast" variant="secondary" onPress={() => toast.show({ title: "Saved draft" })}/>;
}

function Catalog() {
  const s = useCatalog();
  const set = useCatalog.setState;
  return <ScrollView style={{ width: "100%" }} contentContainerStyle={{ padding: 16, maxWidth: 900, gap: 4 }}>
    <Text role="heading" aria-level={1} {...{ className: "text-xl font-semibold text-text" }}>Component catalog</Text>
    <Text testID="events" {...{ className: "text-sm text-text-muted" }}>{s.events.join(" · ") || "No events"}</Text>
    <PortalProvider>
    <ToastProvider viewport={false}>

    <Entry id="Card"><Card><Text {...{ className: "text-text" }}>Card body</Text></Card><RootCard><Text {...{ className: "text-text" }}>Root Card body</Text></RootCard></Entry>
    {/* RailLayout is the new name of NavigationShell; both names render the same component. */}
    <Entry id="RailLayout">
      {[RailLayout, RootRailLayout].map((Layout, index) => <View key={index} style={{ height: 160 }}>
        <Layout edge="right" rail={<NavigationRail edge="right" label={index ? "Root layout sections" : "Layout sections"}
          items={[{ id: "library", label: index ? "Root layout library" : "Layout library" }, { id: "editor", label: index ? "Root layout editor" : "Layout editor" }]}
          selectedId={s.rail} onSelectionChange={rail => set({ rail })}/>}>
          <Text {...{ className: "text-text" }}>{`Layout section: ${s.rail}`}</Text>
        </Layout></View>)}
    </Entry>
    <Entry id="NavigationShell">
      {[NavigationShell, RootShell].map((Shell, index) => <View key={index} style={{ height: 160 }}>
        <Shell edge="left" rail={<NavigationRail edge="left" label={index ? "Root sections" : "Sections"}
          items={[{ id: "library", label: index ? "Root library" : "Library" }, { id: "editor", label: index ? "Root editor" : "Editor" }]}
          selectedId={s.rail} onSelectionChange={rail => set({ rail })}/>}>
          <Text {...{ className: "text-text" }}>{`Section: ${s.rail}`}</Text>
        </Shell></View>)}
    </Entry>
    <Entry id="FieldGroup"><FieldGroup title="Account"><FieldSection title="Profile"><Text {...{ className: "text-text" }}>Name and avatar</Text></FieldSection></FieldGroup></Entry>
    <Entry id="TreeGrid"><View style={{ height: 160 }}><TreeGrid label="Files" columns={[{ id: "size", title: "Size" }]}
      nodes={[{ id: "src", label: "src", values: { size: "4 files" }, children: [{ id: "a", label: "app.tsx", values: { size: "2 KB" } }] }]}/></View></Entry>
    <Entry id="FocusScope"><FocusScope scope={focusScope} style={{ flexDirection: "row", gap: 8 }}>
      <ScopeItem id="first" label="First stop"/><ScopeItem id="second" label="Second stop"/>
    </FocusScope></Entry>
    <Entry id="Scheduler"><View style={{ height: 280 }}><Scheduler day={schedulerDay} now={new Date("2026-12-23T14:30:00Z")} view="day"/></View></Entry>
    <Entry id="ProgressBar"><ProgressBar label="Upload" value={40} showValue/><ProgressBar label="Syncing" indeterminate/></Entry>
    <Entry id="Spinner"><Spinner label="Loading orders"/></Entry>
    <Entry id="Toast"><Toast title="Draft saved" description="Saved to this device." onDismiss={() => log("toast dismissed")}/>
      <ToastTrigger/><ToastViewport/></Entry>
    <Entry id="Checkbox"><Checkbox label="Email me updates" checked={s.checked} onCheckedChange={checked => set({ checked })}/></Entry>
    <Entry id="Field">
      <Field label="Email" description="Used for receipts only.">{({ controlProps }) => <Input {...controlProps} value={s.query} onChangeText={query => set({ query })} className="rounded-control border border-border bg-surface-raised px-3 text-text"/>}</Field>
      <Label>Standalone label</Label><HelperText>Helper text under a control.</HelperText>
    </Entry>
    <Entry id="RadioGroup"><RadioGroup label="Size" value={s.size} onValueChange={size => set({ size })}>
      <RadioGroupItem value="s" label="Small"/><RadioGroupItem value="m" label="Medium"/><Radio value="l" label="Large"/>
    </RadioGroup></Entry>
    <Entry id="SettingSwitch"><SettingSwitch label="Auto-save" on={s.setting} onChange={setting => set({ setting })} disabled={false} styled/></Entry>
    <Entry id="Switch"><Switch label="Wi-Fi" value={s.on} onValueChange={on => set({ on })}/></Entry>
    <Entry id="Textarea"><Field label="Notes">{({ controlProps }) => <Textarea {...controlProps} value={s.note} onChangeText={note => set({ note })}/>}</Field></Entry>
    <Entry id="PanResponderDrag"><PanResponderDrag onBegin={() => log("drag begin")} onMove={noop} onRelease={() => log("drag release")} onCancel={noop}>
      <View style={{ width: 120, height: 44 }} {...{ className: "items-center justify-center rounded-control border border-border" }}><Text {...{ className: "text-text" }}>Drag me</Text></View>
    </PanResponderDrag></Entry>
    <Entry id="GestureHandlerDrag"><GestureHandlerDrag onBegin={() => log("gh begin")} onMove={noop} onRelease={noop} onCancel={noop}>
      <View style={{ width: 120, height: 44 }} {...{ className: "items-center justify-center rounded-control border border-border" }}><Text {...{ className: "text-text" }}>Drag handle</Text></View>
    </GestureHandlerDrag></Entry>
    <Entry id="CanvasGestureRelations"><CanvasGestureRelations value={{ gestures: [], onePointerPan: false }}><Text {...{ className: "text-text" }}>Canvas relations scope</Text></CanvasGestureRelations></Entry>
    <Entry id="EditorInteractionScope"><EditorInteractionScope value={null}><Text {...{ className: "text-text" }}>Editor scope</Text></EditorInteractionScope></Entry>
    <Entry id="Article"><Article aria-label="Release notes"><Text {...{ className: "text-text" }}>Article body</Text></Article>
      <Aside aria-label="Related"><Text {...{ className: "text-text" }}>Aside body</Text></Aside></Entry>
    <Entry id="AdaptiveColumns"><AdaptiveColumns gap={12}><AdaptiveColumn minWidth={200}><Text {...{ className: "text-text" }}>Column one</Text></AdaptiveColumn>
      <AdaptiveColumn minWidth={200}><Text {...{ className: "text-text" }}>Column two</Text></AdaptiveColumn></AdaptiveColumns></Entry>
    <Entry id="ContentFrame"><ContentFrame maxWidth={480}><Text {...{ className: "text-text" }}>A readable measure.</Text></ContentFrame></Entry>
    <Entry id="CollapsibleDrawer"><View style={{ height: 200 }}><CollapsibleDrawer mode="expanded" open={s.drawerOpen} onOpenChange={drawerOpen => set({ drawerOpen })}
      items={[{ id: "inbox", label: "Inbox" }, { id: "sent", label: "Sent" }]} selectedId={s.drawer} onSelectionChange={drawer => set({ drawer })}>
      <Text {...{ className: "text-text" }}>{`Folder: ${s.drawer}`}</Text></CollapsibleDrawer></View></Entry>
    <Entry id="AlertDialog"><Button title="Delete draft" variant="danger" onPress={() => set({ alert: true })}/>
      <AlertDialog open={s.alert} onOpenChange={alert => set({ alert })} title="Delete this draft?" description="This can't be undone."
        confirmLabel="Delete draft" onConfirm={() => { log("deleted"); set({ alert: false }); }}/></Entry>
    <Entry id="AnchoredPopover"><AnchoredPopover open={s.popover} onOpenChange={popover => set({ popover })} accessibilityLabel="Filter options"
      trigger={<Text {...{ className: "text-text" }}>Filters</Text>}><Text {...{ className: "text-text" }}>Popover body</Text></AnchoredPopover></Entry>
    <Entry id="CommandPopover"><Button title="Open commands" variant="secondary" onPress={() => set({ commands: true })}/>
      <CommandPopover visible={s.commands} anchor={{ x: 16, y: 16, width: 120, height: 44 }} usableRegions={REGION}
      items={[{ id: "copy", label: "Copy" }, { id: "paste", label: "Paste" }]}
      onSelect={item => { log(`command ${typeof item === "string" ? item : item.id}`); set({ commands: false }); }} onDismiss={() => set({ commands: false })}/></Entry>
    <Entry id="Dialog"><Button title="Open dialog" variant="secondary" onPress={() => set({ dialog: true })}/>
      <Dialog open={s.dialog} onOpenChange={dialog => set({ dialog })} title="Rename file"><Text {...{ className: "text-text" }}>Dialog body</Text></Dialog></Entry>
    <Entry id="Portal"><PortalHost/><Portal><Text {...{ className: "text-text" }}>Content rendered through a portal</Text></Portal></Entry>
    <Entry id="Sheet"><Button title="Open sheet" variant="secondary" onPress={() => set({ sheet: true })}/>
      <Sheet open={s.sheet} onOpenChange={sheet => set({ sheet })} title="Share" closeLabel="Close share sheet"><Text {...{ className: "text-text" }}>Sheet body</Text></Sheet></Entry>
    <Entry id="AssetBrowser"><View style={{ height: 220 }}><AssetBrowser locationId="drive" path={[]} revision="1" selectedIds={s.selected}
      entries={[{ id: "f1", name: "Photos", kind: "folder" }, { id: "a1", name: "cover.png", kind: "file", byteLength: 2048 }]}
      onSelectionChange={selected => set({ selected: [...selected] })} onOpen={() => log("asset open")} onNavigate={noop}/></View></Entry>
    <Entry id="FindReplaceContent"><FindReplaceContent document={{ id: "doc", revision: "1" }} onFind={() => ({ token: "t", total: 0, matches: [] })} onNavigate={noop} onReplace={noop}/></Entry>
    <Entry id="FindReplacePopover"><FindReplacePopover open={s.findOpen} onOpenChange={findOpen => set({ findOpen })} trigger={<Text {...{ className: "text-text" }}>Find</Text>}
      document={{ id: "doc", revision: "1" }} onFind={() => ({ token: "t", total: 0, matches: [] })} onNavigate={noop} onReplace={noop}/></Entry>
    <Entry id="HistoryPanel"><HistoryPanel documentId="doc" revision="1" cursor={s.cursor} onJump={jump => set({ cursor: typeof jump === "number" ? jump : (jump as { cursor: number }).cursor })}
      entries={[{ id: "h1", label: "Typed title" }, { id: "h2", label: "Bolded heading" }]}/></Entry>
    <Entry id="InspectorSearch"><InspectorSearch query={s.query} onQueryChange={query => set({ query })}/></Entry>
    {/* NumericScrubField is the older name of PrecisionScrubber. */}
    <Entry id="NumericScrubField"><NumericScrubField label="Layer opacity" value={40} min={0} max={100} step={1} unit="%" onCommit={value => log(`scrub ${value}`)}/></Entry>
    <Entry id="MenuButton"><MenuButton label="More actions" items={[{ id: "dup", label: "Duplicate" }, { id: "del", label: "Delete", danger: true }]}
      onSelect={item => log(`menu ${typeof item === "string" ? item : item.id}`)}><Text {...{ className: "text-text" }}>More</Text></MenuButton></Entry>
    <Entry id="ToastAndProgress"><ToastAndProgress scope="catalog" onDismissToast={noop} onJobAction={(id, action) => log(`job ${id} ${action}`)}
      toasts={[{ id: "t1", title: "Export finished", tone: "success" }]}
      jobs={[{ id: "j1", title: "Uploading", progress: 0.4, actions: ["cancel"], status: "running" }]}/></Entry>
    <Entry id="InspectorPanelContext"><InspectorPanelContext value={{ query: "", registry }}>
      <InspectorSectionContext value={{ path: [], disabled: false, depth: 1 }}><Text {...{ className: "text-text" }}>Inspector scope</Text></InspectorSectionContext>
    </InspectorPanelContext></Entry>
    <Entry id="TronThemeProvider"><TronThemeProvider theme={tronDarkTheme}><Card><Text {...{ className: "text-text" }}>Dark theme subtree</Text></Card></TronThemeProvider></Entry>

    <Entry id="NativeDropdown">
      <NativeDropdown label="Plan" value={s.dropdown} onValueChange={dropdown => set({ dropdown })} options={[{ value: "one", label: "Starter" }, { value: "two", label: "Team" }]}/>
      <RootNativeDropdown label="Billing" value={s.dropdown} onValueChange={dropdown => set({ dropdown })} options={[{ value: "one", label: "Monthly" }, { value: "two", label: "Yearly" }]}/>
    </Entry>
    <Entry id="ContextMenu"><ContextMenu accessibilityLabel="Photo actions" actions={[{ id: "share", title: "Share" }]} onAction={id => log(`context ${id}`)}>
      <Text {...{ className: "text-text" }}>Right-click this photo</Text></ContextMenu></Entry>
    {/* NativeContextMenu is the new name of the expo-controls ContextMenu. */}
    <Entry id="NativeContextMenu">{[NativeContextMenu, AliasNativeContextMenu].map((Menu, index) =>
      <Menu key={index} accessibilityLabel={index ? "Clip actions" : "Layer actions"} actions={[{ id: "copy", title: "Copy" }]} onAction={id => log(`native context ${id}`)}>
        <Text {...{ className: "text-text" }}>{index ? "Right-click this clip" : "Right-click this layer"}</Text></Menu>)}</Entry>
    <Entry id="ExpoFindReplacePopover"><ExpoFindReplacePopover open={s.expoFindOpen} onOpenChange={expoFindOpen => set({ expoFindOpen })} trigger={<Text {...{ className: "text-text" }}>Find in note</Text>}
      document={{ id: "doc", revision: "1" }} onFind={() => ({ token: "t", total: 0, matches: [] })} onNavigate={noop} onReplace={noop}/></Entry>
    <Entry id="NativeActionMenu"><NativeActionMenu accessibilityLabel="Row actions" actions={[{ id: "archive", title: "Archive" }]} onAction={id => log(`action ${id}`)}
      trigger={<Text {...{ className: "text-text" }}>Row actions</Text>}/></Entry>
    <Entry id="NativePopover"><NativePopover accessibilityLabel="Details" open={s.nativePopover} onOpenChange={nativePopover => set({ nativePopover })}
      trigger={<Text {...{ className: "text-text" }}>Details</Text>}><Text {...{ className: "text-text" }}>Popover details</Text></NativePopover></Entry>
    <Entry id="NativeSliderField"><NativeSliderField label="Brightness" min={0} max={100} step={1} value={s.slider} onCommit={slider => set({ slider })}/></Entry>
    <Entry id="NativeSplitButton"><NativeSplitButton label="Export" onPress={() => log("export")} actions={[{ id: "pdf", title: "Export PDF" }]} onAction={id => log(`split ${id}`)}/></Entry>
    <Entry id="Tooltip"><Tooltip label="Copies the link"><Text {...{ className: "text-text" }}>Copy link</Text></Tooltip></Entry>

    <Entry id="Icons">
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <TronIcon name="navigation/chevron-left" accessibilityLabel="Back"/><ForgeIcon name="navigation/chevron-right" accessibilityLabel="Forward"/>
        <TronIconButton name="navigation/chevron-up" label="Scroll up" onPress={() => log("icon up")}/><ForgeIconButton name="navigation/chevron-down" label="Scroll down" onPress={() => log("icon down")}/>
        <NativeTronIcon name="navigation/arrow-left" accessibilityLabel="Previous"/><NativeForgeIcon name="navigation/chevron-left" accessibilityLabel="Collapse"/>
        <NativeTronIconButton name="navigation/chevron-right" label="Expand" onPress={() => log("icon expand")}/><NativeForgeIconButton name="navigation/chevron-up" label="Raise" onPress={() => log("icon raise")}/>
      </View>
    </Entry>
    <Entry id="NativeChart"><NativeChart kind="line" series={series} colors={chartColors} width={320} height={160} xAxisLabel="Day" yAxisLabel="Visits"/>
      <RootNativeChart kind="column" series={series} colors={chartColors} width={320} height={160}/></Entry>
    <Entry id="ArcKnob"><ArcKnob label="Gain" value={s.knob} minimum={0} maximum={100} step={1} onCommit={knob => set({ knob })}/>
      <RootArcKnob label="Pan" value={s.knob} minimum={0} maximum={100} step={1} onCommit={knob => set({ knob })}/></Entry>
    <Entry id="XYPad"><XYPad label="Filter" x={s.xy.x} y={s.xy.y} onCommit={xy => set({ xy })}/>
      <RootXYPad label="Position" x={s.xy.x} y={s.xy.y} size={120} onCommit={xy => set({ xy })}/></Entry>
    <Entry id="DisplayP3DiscLayer"><View style={{ flexDirection: "row", gap: 8 }}><DisplayP3DiscLayer size={160} value={1}/><RootDisc size={120} value={0.6}/></View></Entry>
    <Entry id="NativePointerInput"><NativePointerInput label="Sketch pad" width={240} height={120} onBatch={batch => log(`pointer ${(batch as { samples?: unknown[] }).samples?.length ?? 0}`)}/></Entry>
    <Entry id="NativeVideoPlayer"><NativeVideoPlayer sourceId="clip" uri={`${location.origin}/decoder.webm`} label="Decoder test clip" paused muted
      width={240} height={135} onStatus={status => log(`video ${status.status}`)}/></Entry>
    <Entry id="NativeNavigationRail"><View style={{ height: 160 }}><NativeNavigationRail items={[{ id: "home", label: "Home" }, { id: "search", label: "Search" }]}
      selectedId={s.rail === "home" ? "home" : "search"} onSelectionChange={rail => set({ rail })}/></View></Entry>
    <Entry id="AdaptivePaneHost">
      {[AdaptivePaneHost, RootPaneHost].map((Host, index) => <View key={index} style={{ height: 160 }}>
        <Host master={<Text {...{ className: "text-text" }}>List</Text>} detail={<Text {...{ className: "text-text" }}>Detail</Text>}
          masterConfig={{ present: true, minWidth: 200, preferredWidth: 240 }} detailConfig={{ minWidth: 240 }}/></View>)}
    </Entry>
    <Entry id="SafeAreaFoldableLayout"><View style={{ height: 200 }}><SafeAreaFoldableLayout container={{ x: 0, y: 0, width: 800, height: 200 }}
      safeAreaInsets={{ top: 0, right: 0, bottom: 0, left: 0 }} master={<Text {...{ className: "text-text" }}>List pane</Text>} detail={<Text {...{ className: "text-text" }}>Detail pane</Text>}
      masterConfig={{ present: true, minWidth: 200, preferredWidth: 240 }} detailConfig={{ minWidth: 240 }}/></View></Entry>
    <Entry id="ReservedRegionsOverride"><ReservedRegionsOverride regions={fold}><RootRegions regions={[]}><Text {...{ className: "text-text" }}>Simulated hinge at x = 400</Text></RootRegions></ReservedRegionsOverride></Entry>

    </ToastProvider>
    </PortalProvider>
  </ScrollView>;
}

const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get("theme") ?? "light";
document.documentElement.lang = "en";
document.title = "Component catalog";
AppRegistry.registerComponent("V2Catalog", () => Catalog);
AppRegistry.runApplication("V2Catalog", { rootTag: document.getElementById("root") });

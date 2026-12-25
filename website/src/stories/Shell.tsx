import React, { useContext, useMemo, useRef, useSyncExternalStore } from "react";
import { Text, View } from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { createPageWindowHost } from "@nyc-tron/core/window-chrome";
import { Button } from "../../../packages/ui/src/components/Button";
import { WindowTitleBar, useWindowChrome } from "../../../packages/ui/src/components/window/WindowTitleBar";
import { InspectorPanelContext, InspectorSectionContext } from "../../../packages/ui/src/components/shell/inspector-context";
import { findLiteralText, replaceLiteralText } from "../../../packages/ui/src/components/shell/find-replace-model";
import { copyName } from "../../../packages/ui/src/components/shell/workspace-preset-model";
import { useA11yPreferences } from "../../../packages/ui/src/components/shell/FocusAndA11yLayer";
import type { DockLayout } from "../../../packages/ui/src/components/shell/AdaptiveDock";
import type { FindReplaceContentProps } from "../../../packages/ui/src/components/shell/FindReplaceContent";
import { AdaptiveDock } from "../../../packages/ui/src/components/shell/AdaptiveDock";
import { AssetBrowser } from "../../../packages/ui/src/components/shell/AssetBrowser";
import { ContextMenu } from "../../../packages/ui/src/components/shell/ContextMenu";
import { ContextualToolbar } from "../../../packages/ui/src/components/shell/ContextualToolbar";
import { DocumentTabBar } from "../../../packages/ui/src/components/shell/DocumentTabBar";
import { FindReplaceContent } from "../../../packages/ui/src/components/shell/FindReplaceContent";
import { FindReplacePopover } from "../../../packages/ui/src/components/shell/FindReplacePopover";
import { FocusAndA11yLayer } from "../../../packages/ui/src/components/shell/FocusAndA11yLayer";
import { HistoryPanel } from "../../../packages/ui/src/components/shell/HistoryPanel";
import { InspectorPanel } from "../../../packages/ui/src/components/shell/InspectorPanel";
import { InspectorSearch } from "../../../packages/ui/src/components/shell/InspectorSearch";
import { InspectorSection } from "../../../packages/ui/src/components/shell/InspectorSection";
import { KeyboardShortcutHUD } from "../../../packages/ui/src/components/shell/KeyboardShortcutHUD";
import { MenuButton } from "../../../packages/ui/src/components/shell/MenuButton";
import { NumericScrubField } from "../../../packages/ui/src/components/shell/NumericScrubField";
import { PaneSplitter } from "../../../packages/ui/src/components/shell/PaneSplitter";
import { PrecisionScrubber } from "../../../packages/ui/src/components/shell/PrecisionScrubber";
import { PresetGallery } from "../../../packages/ui/src/components/shell/PresetGallery";
import { PropertyRow } from "../../../packages/ui/src/components/shell/PropertyRow";
import { RangeSlider } from "../../../packages/ui/src/components/shell/RangeSlider";
import { RibbonTabs } from "../../../packages/ui/src/components/shell/RibbonTabs";
import { RotaryKnob } from "../../../packages/ui/src/components/shell/RotaryKnob";
import { SliderField } from "../../../packages/ui/src/components/shell/SliderField";
import { SplitButton } from "../../../packages/ui/src/components/shell/SplitButton";
import { StatusBar } from "../../../packages/ui/src/components/shell/StatusBar";
import { ToastAndProgress } from "../../../packages/ui/src/components/shell/ToastAndProgress";
import { ToolRail } from "../../../packages/ui/src/components/shell/ToolRail";
import { UnitInput } from "../../../packages/ui/src/components/shell/UnitInput";
import { WorkspaceHost } from "../../../packages/ui/src/components/shell/WorkspaceHost";
import { WorkspacePresetSwitcher } from "../../../packages/ui/src/components/shell/WorkspacePresetSwitcher";

// Keep edits local to one story, even with several previews on the same page.
function useValue<T>(initial: T) {
  const ref = useRef<StoreApi<T> | null>(null);
  const store = ref.current ??= createStore<T>(() => initial);
  return [useStore(store), (next: T) => store.setState(next, true)] as const;
}

function Copy({ children }: { children: React.ReactNode }) {
  return <Text {...{ className: "text-text" }}>{children}</Text>;
}

function pane(label: string) {
  return <View style={{ flex: 1, padding: 12, alignItems: "center", justifyContent: "center" }}
    {...{ className: "bg-surface-sunken" }}><Copy>{label}</Copy></View>;
}

const panels = [
  { id: "info", title: "Details", content: pane("1080 × 1350 px") },
  { id: "layers", title: "Layers", content: pane("Photo · Title · Caption") },
];
const dock: DockLayout = { right: { panels: ["info","layers"], active: "info", size: 200 }, floating: [] };
const modes = ["Design", "Review"].map(label => ({
  id: label, label, panels: ["info", "layers"],
  defaultLayout: label === "Design" ? dock : { floating: [] },
}));

function Inspector() {
  const [query, search] = useValue("");
  const [expanded, expand] = useValue(true);
  const [opacity, edit] = useValue(80);
  return <View style={{ height: 280 }}>
    <InspectorPanel selection={{ kind: "single", title: "Cover photo", detail: "Image" }}
      query={query} onQueryChange={search}>
      <InspectorSection title="Appearance" expanded={expanded} onExpandedChange={expand}>
        <PropertyRow label="Opacity">
          <UnitInput label="Opacity" hideLabel min={0} max={100} value={opacity} onCommit={edit}/>
        </PropertyRow>
        <PropertyRow label="Blend"><Copy>Multiply</Copy></PropertyRow>
        <ContextReadout/>
      </InspectorSection>
    </InspectorPanel>
  </View>;
}

function ContextReadout() {
  const section = useContext(InspectorSectionContext);
  const panel = useContext(InspectorPanelContext);
  return <Copy>Section depth {section.depth} · Filter {panel?.query || "all properties"}</Copy>;
}

function Find({ popover = false }) {
  const [text, setText] = useValue("East River promenade · East Village");
  const [open, toggle] = useValue(false);
  const [selected, select] = useValue("");
  const props: FindReplaceContentProps = {
    document: { id: "caption", revision: text || "empty" },
    initialQuery: "East",
    onFind: query => findLiteralText(text, query),
    onNavigate: (_, match) => select("Match at position " + (match.start + 1)),
    onReplace: request => {
      setText(replaceLiteralText({ ...request.query.document, text }, request));
      select("");
    },
  };
  return <View style={{ gap: 12 }}>
    <Copy>{text}</Copy>
    {popover
      ? <FindReplacePopover {...props} open={open} onOpenChange={toggle} trigger={<Copy>Find and replace</Copy>}/>
      : <FindReplaceContent {...props}/>}
    {selected && <Copy>{selected}</Copy>}
  </View>;
}

function Preferences() {
  const prefs = useA11yPreferences();
  return <View style={{ gap: 10 }}>
    <Copy>Motion {prefs.reduceMotion ? "reduced" : "full"}</Copy>
    <Copy>Contrast {prefs.highContrast ? "high" : "standard"}</Copy>
    <Copy>Input {prefs.inputModality}</Copy>
  </View>;
}

function TitleBar() {
  const { host, open } = useMemo(() => {
    const host = createPageWindowHost();
    const open = () => host.open({ id: "preview", displayId: "page", rect: { x: 0, y: 0, width: 480, height: 240 } });
    open();
    return { host, open };
  }, []);
  const chrome = useWindowChrome(host, "preview");
  const state = useSyncExternalStore(host.subscribe, host.getState, host.getState);
  return state.windows.length
    ? <WindowTitleBar chrome={chrome} title="Trip report" controls={{ kind: "drawn", layout: "windows" }}/>
    : <Button title="Reopen report" onPress={open}/>;
}

function instrument(Control: typeof PrecisionScrubber | typeof SliderField | typeof RotaryKnob) {
  return function Instrument() {
    const [value, commit] = useValue(64);
    return <Control value={value} onCommit={commit} min={0} max={100} step={1} label="Intensity" unit="%"/>;
  };
}
const actions = ["Copy", "Duplicate", "Archive"].map(label => ({ id: label, label }));
const formats = ["PNG","PDF","JPEG"].map(id => ({ id, label: "Export as " + id }));

function command(render: (act: (id: string) => void) => React.ReactNode) {
  return function Command() {
    const [action, set] = useValue("");
    return <View style={{ gap: 12 }}>{render(set)}{action && <Copy>Selected {action}</Copy>}</View>;
  };
}

export const shell: Record<string, React.ComponentType<any>> = {
  AdaptiveDock() {
    const [layout, change] = useValue(dock);
    return <View style={{height:280}}><AdaptiveDock panels={panels} layout={layout} onLayoutChange={change}>
      {pane("Cover page")}
    </AdaptiveDock></View>;
  },
  AssetBrowser() {
    const [selected, choose] = useValue<readonly string[]>(["Map.png"]);
    const [name, open] = useValue("");
    return <>
      <AssetBrowser locationId="trip" revision="1" path={[{ id: "trip", label: "Road trip" }]}
        entries={["Map.png","Itinerary.pdf","Postcard.jpg"].map(id => ({ id, name: id, kind: "file" }))}
        selectedIds={selected} onSelectionChange={choose} onOpen={({ entry }) => open(entry.name)}
        onNavigate={() => open("")} height={280}/>
      {name && <Copy>Opened {name}</Copy>}
    </>;
  },
  ContextMenu: command(act => <ContextMenu label="Trip report" accessibilityRole="button" items={actions}
    onSelect={act} style={{ padding: 20 }}><Copy>Trip report · Right-click or long press for actions</Copy></ContextMenu>),
  ContextualToolbar: command(act => <ContextualToolbar label="Document actions" selectionKind="document" items={actions} onAction={act}/>),
  DocumentTabBar() {
    const [active, select] = useValue("Itinerary");
    return <DocumentTabBar documents={["Itinerary","Budget","Notes"].map(id => ({ id, title: id, dirty: id === "Budget" }))}
      activeId={active} onActivate={select}/>;
  },
  FindReplaceContent: Find,
  FindReplacePopover: () => <Find popover/>,
  FocusAndA11yLayer: () => <FocusAndA11yLayer><Preferences/></FocusAndA11yLayer>,
  HistoryPanel() {
    const [cursor, jump] = useValue(2);
    return <HistoryPanel documentId="trip" revision="1" entries={["Add photo","Crop photo","Add caption"].map(id => ({ id, label: id }))}
      cursor={cursor} onJump={request => jump(request.cursor)} height={250}/>;
  },
  InspectorPanel: Inspector,
  InspectorSection: Inspector,
  InspectorSearch: Inspector,
  PropertyRow: Inspector,
  InspectorPanelContext: Inspector,
  InspectorSectionContext: Inspector,
  KeyboardShortcutHUD() {
    const [visible, show] = useValue(false);
    return <><Button title="View keyboard shortcuts" onPress={() => show(true)}/>
      <KeyboardShortcutHUD visible={visible} onDismiss={() => show(false)} commands={[
        { id: "open", label: "Open file", binding: "Mod+O" },
        { id: "save", label: "Save", binding: "Mod+S" },
      ]}/></>;
  },
  MenuButton: command(act => <MenuButton label="Document actions" items={actions} onSelect={act}><Copy>Actions ▾</Copy></MenuButton>),
  NumericScrubField: instrument(NumericScrubField),
  PaneSplitter() {
    const [size, commit] = useValue(160);
    return <View style={{height:160}}><PaneSplitter axis="horizontal" label="Resize notes"
      size={size} onCommit={commit} start={pane("Notes")} end={pane("Preview")}/></View>;
  },
  PrecisionScrubber: instrument(PrecisionScrubber),
  PresetGallery() {
    const [picked, choose] = useValue("Regular");
    return <PresetGallery label="Type presets" selectedId={picked} onSelect={choose}
      presets={["Light","Regular","Bold"].map((name, i) => ({ id: name, name,
        preview: <Text {...{ className: "text-text" }} style={{ fontSize: 26, fontWeight: (["300","400","700"] as const)[i] }}>Aa</Text> }))}/>;
  },
  RangeSlider() {
    const [value, commit] = useValue<readonly [number, number]>([20, 75]);
    return <RangeSlider label="Brightness range" min={0} max={100} step={1} value={value} onCommit={commit}/>;
  },
  RibbonTabs() {
    const [tab, select] = useValue("File");
    const [action, run] = useValue("");
    return <><RibbonTabs activeTabId={tab} onTabChange={select} onCommand={run}
      tabs={["File","Edit"].map(label => ({ id: label, label, groups: [{ id: label + "-group", label,
        commands: (label === "File" ? formats : actions).map(item => ({ ...item, kind: "button" as const })) }] }))}/>
      {action && <Copy>Selected {action}</Copy>}</>;
  },
  RotaryKnob: instrument(RotaryKnob),
  SliderField: instrument(SliderField),
  SplitButton: command(act => <SplitButton variant="primary" label="Export" onPress={() => act("PNG")} items={formats} onSelect={act}/>),
  StatusBar() {
    const [zoom, change] = useValue(100);
    return <StatusBar zoom={{ value: zoom, onChange: change }} selection={{ count: 2 }}
      activity={{ kind: "rendering", progress: 0.72 }}/>;
  },
  ToastAndProgress() {
    const [visible, show] = useValue(true);
    const [paused, pause] = useValue(false);
    return <ToastAndProgress scope="preview" toasts={visible ? [{ id: "save", title: "Changes saved", tone: "success" }] : []}
      onDismissToast={() => show(false)} jobs={[{ id: "upload", title: "Uploading photos", progress: .65,
        status: paused ? "paused" : "running", actions: [paused ? "resume" : "pause"] }]}
      onJobAction={(_, action) => pause(action === "pause")}/>;
  },
  ToolRail() {
    const [tool, choose] = useValue("Text");
    return <ToolRail edge="bottom" expanded activeToolId={tool} onSelectTool={choose}
      tools={["Text","Line","Shape"].map((id, i) => ({ id, label: id, icon: <Copy>{["T","∕","□"][i]}</Copy> }))}/>;
  },
  UnitInput() {
    const [width, commit] = useValue(240);
    return <UnitInput label="Width" min={0} max={1024} value={width} onCommit={commit}/>;
  },
  WorkspaceHost() {
    const [mode, select] = useValue("Design");
    const [layouts, change] = useValue<Record<string, DockLayout>>({});
    return <WorkspaceHost style={{ height: 350 }} document={{ id: "trip", title: "Travel journal" }}
      modes={modes} activeModeId={mode} onModeChange={select} layouts={layouts}
      panels={panels} onLayoutChange={(id, layout) => change({ ...layouts, [id]: layout })} canvas={pane("Cover page")}/>;
  },
  WorkspacePresetSwitcher() {
    const [presets, save] = useValue(["Design","Review"].map((name, i) => ({ id: name, name, builtIn: true, modified: i === 0 })));
    const [active, select] = useValue("Design");
    const count = useRef(0);
    function add(name: string) {
      const id = "preset-" + ++count.current;
      save([...presets, { id, name, builtIn: false, modified: false }]);
      select(id);
    }
    return <WorkspacePresetSwitcher presets={presets} activeId={active} onSelect={select} onSaveAs={add}
      onRename={(id, name) => save(presets.map(p => p.id === id ? { ...p, name } : p))}
      onDuplicate={id => add(copyName(presets.find(p => p.id === id)!.name, presets))}
      onDelete={id => { save(presets.filter(p => p.id !== id)); select("Design"); }}
      onReset={id => save(presets.map(p => p.id === id ? { ...p, modified: false } : p))}/>;
  },
  WindowTitleBar: TitleBar,
};

import {useRef} from "react";
import type React from "react";
import {DownloadLink} from "../../../packages/ui/src/components/html/Document.web";
import { Text, View } from "react-native";
import { Button } from "../../../packages/ui/src/components/Button";
import { Card } from "../../../packages/ui/src/components/Card";
import { DragGrabHandle } from "../../../packages/ui/src/components/DragGrabHandle";
import { FieldGroup, FieldSection } from "../../../packages/ui/src/components/FieldGroup";
import { IconButton } from "../../../packages/ui/src/components/IconButton";
import { LinkButton } from "../../../packages/ui/src/components/LinkButton.web";
import { List, ListItem } from "../../../packages/ui/src/components/List";
import { NavigationRail, RailLayout } from "../../../packages/ui/src/components/NavigationRail";
import { TextField } from "../../../packages/ui/src/components/TextField";
import { Toolbar } from "../../../packages/ui/src/components/Toolbar";
import { Avatar } from "../../../packages/ui/src/components/content/Avatar";
import { Image } from "../../../packages/ui/src/components/content/Image";
import { KeyValueList } from "../../../packages/ui/src/components/content/KeyValueList";
import { MaskedValue } from "../../../packages/ui/src/components/content/MaskedValue";
import { Photo } from "../../../packages/ui/src/components/content/Photo";
import { Timestamp } from "../../../packages/ui/src/components/content/Timestamp";
import { CheckRow, Checklist } from "../../../packages/ui/src/components/data/Checklist";
import { DataTable } from "../../../packages/ui/src/components/data/DataTable";
import { DaySchedule } from "../../../packages/ui/src/components/data/DaySchedule";
import { FilterBar, FilterChip, ToggleChip } from "../../../packages/ui/src/components/data/FilterBar";
import { Scheduler } from "../../../packages/ui/src/components/data/Scheduler.web";
import { FocusScope, createFocusScope, useFocusItem } from "../../../packages/ui/src/components/shell/FocusScope";
import { Pagination } from "../../../packages/ui/src/components/data/Pagination";
import { RelationshipPicker } from "../../../packages/ui/src/components/data/RelationshipPicker";
import { SortableList } from "../../../packages/ui/src/components/data/SortableList";
import { StatCard } from "../../../packages/ui/src/components/data/StatCard";
import { Timeline } from "../../../packages/ui/src/components/data/Timeline";
import { TreeGrid } from "../../../packages/ui/src/components/data/TreeGrid";
import { VirtualList } from "../../../packages/ui/src/components/data/VirtualList";
import { Banner } from "../../../packages/ui/src/components/feedback/Banner";
import { CircularProgress } from "../../../packages/ui/src/components/feedback/CircularProgress.web";
import { CopyButton } from "../../../packages/ui/src/components/feedback/CopyButton";
import { EmptyState } from "../../../packages/ui/src/components/feedback/EmptyState";
import { ErrorMessage } from "../../../packages/ui/src/components/feedback/ErrorMessage";
import { LoadingSkeleton } from "../../../packages/ui/src/components/feedback/LoadingSkeleton";
import { NotificationPreview } from "../../../packages/ui/src/components/feedback/NotificationPreview";
import { StatusDot } from "../../../packages/ui/src/components/feedback/StatusDot";
import { Toast, ToastProvider, ToastViewport, useToast } from "../../../packages/ui/src/components/feedback/Toast.web";
import { DropZone } from "../../../packages/ui/src/components/files/DropZone.web";
import { FileImportExportSheet } from "../../../packages/ui/src/components/files/FileImportExportSheet.web";
import { FilePicker } from "../../../packages/ui/src/components/files/FilePicker.web";
import { UploadManager } from "../../../packages/ui/src/components/files/UploadManager";
import { CalendarMonthGrid } from "../../../packages/ui/src/components/forms/CalendarMonthGrid";
import { Checkbox } from "../../../packages/ui/src/components/forms/Checkbox";
import { Field, HelperText, Label } from "../../../packages/ui/src/components/forms/Field";
import { OptionPicker } from "../../../packages/ui/src/components/forms/OptionPicker.web";
import { Switch } from "../../../packages/ui/src/components/forms/Switch";
import { Textarea } from "../../../packages/ui/src/components/forms/Textarea";
import { TimezonePicker } from "../../../packages/ui/src/components/forms/TimezonePicker";
import { useLocalStore } from "../../../packages/ui/src/components/useLocalStore";

const routes = ["Canal St", "Union Square", "Times Square"].map((label, index) => ({
  id: String(index), label, value: label, minutes: [4, 9, 15][index],
}));
const arrivalColumns = [
  { accessorKey: "label", header: "Station" },
  { accessorKey: "minutes", header: "Minutes" },
];
const date = Date.UTC(2026, 9, 12, 14);
const skyline = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200">
  <defs><linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#5149ac"/><stop offset="1" stop-color="#ffb39a"/></linearGradient></defs>
  <path fill="url(#sunset)" d="M0 0h420v200H0z"/>
  <circle cx="276" cy="99" r="45" fill="#ffdda3"/>
  <path fill="#443777" d="M0 120h37V84h26v49h62V92h31v38h64v-25h24v42h49v-27h38V47h20v70h46V76h23v124H0z"/>
  <path fill="#201c47" d="M0 145h31v-33h31v41h15V86h9V60h7l3-44 4 44h7v26h10v67h23v-38h42v49h23v-25h41v31h57v-34h62V88h28v50h27v62H0z"/>
</svg>`);
const imageProps = { alt: "The evening sun behind the Manhattan skyline", style: { width: "100%" as const, maxWidth: 640, alignSelf: "center" as const }, aspectRatio: 2.1 };

function Favorite() {
  const [saved, state] = useLocalStore(() => false);
  return <IconButton aria-label={saved ? "Remove favorite" : "Add favorite"}
    icon={<Text className="text-text" style={{fontSize:24}}>{saved ? "★" : "☆"}</Text>}
    variant="outline" onPress={() => state.set(!saved)} />;
}

function Fields() {
  return <FieldGroup><FieldSection title="Profile" footer="This name appears on your posts.">
    <TextField id="display-name" label="Display name" defaultValue="Alex Chen" />
  </FieldSection></FieldGroup>;
}

function Stations() {
  const [selected, state] = useLocalStore(() => "0");
  return <List aria-label="Stations">{routes.map(stop =>
    <ListItem key={stop.id} selected={selected === stop.id} onPress={() => state.set(stop.id)}
      supportingText={stop.minutes + " min"}>{stop.label}</ListItem>)}</List>;
}

function Navigation({shell = false}: {shell?:boolean}) {
  const [selected, state] = useLocalStore(() => "overview");
  const rail = <NavigationRail edge="left" items={[
    {id:"overview",label:"Overview"}, {id:"details",label:"Details"},
    {id:"disabled",label:"Disabled",disabled:true},
  ]} selectedId={selected} onSelectionChange={state.set} />;
  const content = <Text aria-live="polite" className="text-text">Selected: {selected}</Text>;
  return <View testID="component-demo">{shell ? <RailLayout edge="left" rail={rail}>{content}</RailLayout> : <>{rail}{content}</>}</View>;
}

function Checks() {
  return <Checklist label="Departure checks">
    <CheckRow label="Tickets" result={{kind:"pass"}} />
    <CheckRow label="Platform" result={{kind:"pending"}} />
  </Checklist>;
}

function Filters() {
  const [enabled, state] = useLocalStore(() => true);
  return <FilterBar count={Number(enabled)} onClearAll={() => state.set(false)}
    onAddFilter={enabled ? undefined : () => state.set(true)}>
    {enabled && <FilterChip label="Line" value="Express" onRemove={() => state.set(false)} />}
  </FilterBar>;
}

function Media() {
  const [photos, state] = useLocalStore(() => true);
  return <View role="group" aria-label="Show" style={{ flexDirection: "row", gap: 8 }}>
    <ToggleChip label="Photos" selected={photos} onSelectedChange={state.set} />
  </View>;
}

const tourScope = createFocusScope();
function Stop({ id, label }: { id: string; label: string }) {
  const { ringClassName, ref } = useFocusItem({ id });
  return <View ref={ref as never} {...{ className: `rounded-control border border-border px-3 py-2 ${ringClassName}` }}>
    <Text {...{ className: "text-text" }}>{label}</Text>
  </View>;
}
function Stops() {
  return <FocusScope scope={tourScope} style={{ flexDirection: "row", gap: 8 }}>
    {routes.map(r => <Stop key={r.id} id={r.id} label={r.label} />)}
  </FocusScope>;
}

function Tours() {
  const [view, state] = useLocalStore<"day" | "week">(() => "day");
  return <View style={{ height: 320 }}><Scheduler view={view} onViewChange={state.set} now={new Date(date)} day={{
    dayStart: new Date(date), timeZone: "UTC", startHour: 9, endHour: 17,
    resources: [{ id: "tour", label: "Walking tour" }],
    events: routes.map((r, i) => ({ id: r.id, resourceId: "tour", title: r.label,
      start: new Date(date - 3_600_000 + i * 3_600_000), end: new Date(date - 900_000 + i * 3_600_000) })),
  }} /></View>;
}

function ToastTrigger() {
  const toast = useToast();
  return <Button title="Show toast" onPress={() => toast.show({title:"Route saved"})} />;
}

function ToastQueue() {
  return <View style={{minHeight:160}}><ToastProvider viewport={false}>
    <ToastTrigger /><ToastViewport />
  </ToastProvider></View>;
}

function Notes() {
  return <Field label="Notes" description="Up to 120 characters">
    <Textarea maxLength={120} placeholder="Add a reminder…" />
  </Field>;
}

function ExportSheet() {
  const download = useRef<HTMLAnchorElement>(null);
  const [visible, sheet] = useLocalStore(() => false);
  const [settings, state] = useLocalStore<import("../../../packages/ui/src/components/files/file-transfer-model").ExportSettings>(
    () => ({formatId:"text", destination:"download", filename:"stations.txt", metadata:{}}));
  return <>
    <DownloadLink ref={download} hidden download={settings.filename}
      href={"data:text/plain;charset=utf-8," + encodeURIComponent(routes.map(r => r.label).join("\n"))} />
    <Button title="Export station list" onPress={() => sheet.set(true)} />
    <FileImportExportSheet mode="export" visible={visible} onClose={() => sheet.set(false)}
      settings={settings} onSettingsChange={state.set} status={{kind:"idle"}}
      formats={[{id:"text",label:"Plain text",extension:"txt",mimeType:"text/plain"}]}
      destinations={[{id:"download",available:true}]}
      onExport={({filename}) => {
        const link = download.current;
        if (!link) return;
        link.download = filename;
        link.click();
        sheet.set(false);
      }} />
  </>;
}

export const basics: Record<string, React.ComponentType<any>> = {
  Button({title="Try Button",disabled,loading,variant,size}) {
    const [count, state] = useLocalStore(() => 0);
    return <>
      <Button testID="docs-demo-button" title={title} disabled={disabled} loading={loading}
        variant={variant} size={size} onPress={() => state.set(count + 1)} />
      <Text className="text-text-muted" testID="press-result" aria-live="polite">
        Pressed {count} {count === 1 ? "time" : "times"}
      </Text>
    </>;
  },
  Card: () => <Card><Text className="font-semibold text-text">Union Square</Text>
    <Text className="text-text-muted">Next train in 9 minutes</Text></Card>,
  DragGrabHandle() {
    const [status, state] = useLocalStore(() => "Drag the handle");
    return <><DragGrabHandle label="Move stop" onStart={() => state.set("Moving")}
      onMove={({x,y}) => state.set(Math.round(x) + ", " + Math.round(y))}
      onCommit={() => state.set("Dropped")} onCancel={() => state.set("Canceled")} />
      <Text className="text-text">{status}</Text></>;
  },
  FieldGroup: Fields,
  FieldSection: Fields,
  IconButton: Favorite,
  LinkButton: ({inset,...args}) => <LinkButton title="View on GitHub" href="https://github.com/mikevocalz/NYC-Tron-UI" {...args} />,
  List: Stations,
  ListItem: Stations,
  NavigationRail: Navigation,
  NavigationShell: () => <Navigation shell />,
  RailLayout: () => <Navigation shell />,
  TextField: ({inset,...args}) => <TextField id="docs-field" label="Project name" placeholder="Weekend plans" {...args} />,
  Toolbar: ({inset,...args}) => <Toolbar title="Saved stations" actions={<Favorite />} {...args} />,
  Avatar: ({inset,...args}) => <Avatar name="Alex Chen" size="lg" {...args} />,
  Image: () => <Image {...imageProps} source={skyline} />,
  Photo: () => <Photo {...imageProps} image={{src:skyline}} />,
  KeyValueList: () => <KeyValueList items={routes.map(r => ({key:r.id,label:r.label,value:r.minutes+" min"}))} />,
  MaskedValue() {
    const [visible, state] = useLocalStore(() => false);
    return <MaskedValue label="Ticket number" mask="•••• 4792" revealedValue={visible ? "0342 4792" : undefined}
      onRevealRequest={() => state.set(true)} onHide={() => state.set(false)} />;
  },
  Timestamp: () => <Timestamp at={date} dateStyle="long" timeZone="America/New_York" />,
  CheckRow: Checks,
  Checklist: Checks,
  DataTable: () => <DataTable data={routes} columns={arrivalColumns} />,
  DaySchedule: () => <DaySchedule title="Monday" entries={routes.map((r,i) => ({
    id:r.id,resourceId:"tour",resourceLabel:"Walking tour",title:r.label,startMinute:600+i*60,endMinute:645+i*60,
  }))} />,
  FilterBar: Filters,
  FilterChip: Filters,
  ToggleChip: Media,
  Scheduler: Tours,
  FocusScope: Stops,
  Pagination() {
    const [page,state] = useLocalStore(() => 1);
    return <Pagination page={page} pageSize={10} totalCount={72} onPageChange={state.set} />;
  },
  RelationshipPicker() {
    const [ids,selection] = useLocalStore<readonly string[]>(() => ["0"]);
    const [query,search] = useLocalStore(() => "");
    return <RelationshipPicker label="Stations" options={routes.filter(r => r.label.toLowerCase().includes(query.toLowerCase()))}
      selectedIds={ids} onSelectionChange={selection.set} query={query} onQueryChange={search.set} />;
  },
  SortableList() {
    const [items,state] = useLocalStore<readonly {id:string;label:string}[]>(() => routes);
    return <SortableList label="Stop order" items={items} onChange={state.set} />;
  },
  StatCard: ({inset,...args}) => <StatCard label="Weekly rides" value="12,084" trend="up" {...args} />,
  Timeline: () => <Timeline label="Arrivals" entries={routes.map(r => ({id:r.id,title:r.label,at:date+r.minutes*60000}))} />,
  TreeGrid: () => <TreeGrid nodes={[{id:"all",label:"Manhattan",children:routes.map(r => ({...r,values:{minutes:r.minutes}}))}]}
    columns={[{id:"minutes",title:"Minutes"}]} defaultExpandedIds={["all"]} style={{height:220}} />,
  VirtualList: () => <VirtualList items={Array.from({length:500},(_,i) => "Station " + (i+1))}
    label="Stations" getKey={item => item} style={{height:180}} fixedRowHeight={44}
    renderItem={item => <Text className="text-text" style={{height:44}}>{item}</Text>} />,
  Banner: ({inset,...args}) => <Banner tone="info" title="Express service resumes at noon" {...args} />,
  CircularProgress: ({inset,...args}) => <CircularProgress label="Download" value={72} max={100} {...args} />,
  CopyButton: ({inset,...args}) => <CopyButton label="Copy station name" value="Union Square" {...args} />,
  EmptyState: ({inset,...args}) => <EmptyState title="No saved routes" description="Star a route to find it here." {...args} />,
  ErrorMessage: ({inset,...args}) => <ErrorMessage message="Choose a departure station." {...args} />,
  LoadingSkeleton: ({inset,...args}) => <LoadingSkeleton count={3} {...args} />,
  NotificationPreview: () => <NotificationPreview appName="Transit" title="Train arriving" body="Your train is two stops away." time="Now" />,
  StatusDot: () => <View style={{flexDirection:"row",alignItems:"center",gap:8}}>
    <StatusDot tone="success" size="lg" /><Text className="text-text">Online</Text></View>,
  Toast: ({inset,...args}) => <Toast title="Route saved" tone="success" {...args} />,
  ToastProvider: ToastQueue,
  ToastViewport: ToastQueue,
  DropZone() {
    const [message,state] = useLocalStore(() => "Files stay on this device.");
    return <DropZone title="Drop a file" description={message} disableObjectUrl
      onDrop={({assets}) => state.set(assets.map(a => a.fileName ?? a.file?.name ?? a.type).join(", "))} />;
  },
  FileImportExportSheet: ExportSheet,
  FilePicker() {
    const [name,state] = useLocalStore(() => "Files stay on this device.");
    return <><FilePicker label="Choose a file" onFiles={files => state.set(files[0]?.name ?? "No selection")} />
      <Text className="text-text">{name}</Text></>;
  },
  UploadManager: () => <UploadManager label="Example uploads" rows={[
    {id:"1",name:"stations.csv",status:"uploaded"},{id:"2",name:"routes.csv",status:"uploading",progress:0.62},
  ]} />,
  CalendarMonthGrid() {
    const [day,state] = useLocalStore(() => "2026-10-12");
    return <CalendarMonthGrid label="Departure date" value={day} onValueChange={state.set}
      markedDates={{"2026-10-05":1,"2026-10-12":2,"2026-10-21":3}} onVisibleMonthChange={() => {}} />;
  },
  Checkbox() {
    const [checked,state] = useLocalStore(() => true);
    return <Checkbox label="Remember this route" checked={checked} onCheckedChange={state.set} />;
  },
  Field: Notes,
  Label: () => <Label required>Destination</Label>,
  HelperText: () => <HelperText>Enter a station name or stop number.</HelperText>,
  OptionPicker() {
    const [value,state] = useLocalStore(() => routes[0].value);
    return <OptionPicker label="Destination" options={routes} value={value} onValueChange={state.set} />;
  },
  Switch() {
    const [enabled,state] = useLocalStore(() => true);
    return <Switch label="Arrival alerts" value={enabled} onValueChange={state.set} />;
  },
  Textarea: Notes,
  TimezonePicker() {
    const [zone,state] = useLocalStore(() => "America/New_York");
    return <TimezonePicker value={zone} onChange={state.set} zones={["America/New_York","Europe/Paris","Asia/Tokyo"]} />;
  },
};

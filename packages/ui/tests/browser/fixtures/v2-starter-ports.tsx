import { AppRegistry, ScrollView, Text, TextInput, View } from "react-native";
import { create } from "zustand";
import { CalendarMonthGrid } from "@nyc-tron/ui/components/forms/CalendarMonthGrid";
import { Pagination } from "@nyc-tron/ui/components/data/Pagination";
import { VirtualList } from "@nyc-tron/ui/components/data/VirtualList";
import { Image } from "@nyc-tron/ui/components/content/Image";
import { Photo } from "@nyc-tron/ui/components/content/Photo";
import { CopyButton } from "@nyc-tron/ui/components/feedback/CopyButton";
import { NotificationPreview } from "@nyc-tron/ui/components/feedback/NotificationPreview";
import { YearGrid, type YearGridStep } from "@nyc-tron/ui/components/forms/YearGrid";
import { CircularProgress } from "@nyc-tron/ui/components/feedback/CircularProgress";
import { Timeline } from "@nyc-tron/ui/components/data/Timeline";
import { Checklist, CheckRow } from "@nyc-tron/ui/components/data/Checklist";
import { FilterBar, FilterChip } from "@nyc-tron/ui/components/data/FilterBar";
import { LinkButton } from "@nyc-tron/ui/components/LinkButton";
import { Collapsible } from "@nyc-tron/ui/components/layout/Collapsible";
import { Timestamp } from "@nyc-tron/ui/components/content/Timestamp";
import { MaskedValue } from "@nyc-tron/ui/components/content/MaskedValue";
import {
  Table, TableBody, TableCaption, TableCell, TableHead, TableHeaderCell, TableRow,
  Form, Fieldset, Legend, Label, FormSubmitButton,
} from "@nyc-tron/ui/components/html";
import { TextField } from "@nyc-tron/ui/components/TextField";
import { FocusScope, createFocusScope, useFocusItem } from "@nyc-tron/ui/components/shell/FocusScope";

type Filter = { label: string; value: string };
const useFixture = create<{
  date?: string; min?: string; max?: string; page: number; pageSize: number; filters: Filter[]; added: number; open: boolean;
  revealed: boolean; note: string; linkPresses: number; submitCount: number; year: number|null; yearStep: YearGridStep;
  wheelPick: string;
}>(() => ({
  wheelPick: "", page: 1, pageSize: 25, added: 0, open: false, revealed: false, note: "", linkPresses: 0, submitCount: 0, year: null, yearStep: "decade",
  filters: [{ label: "Status", value: "Pending" }, { label: "Region", value: "Brooklyn" }],
}));
Object.assign(window, { setCalendarBounds: (min: string, max: string) => useFixture.setState({ min, max }) });
const IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P8z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==";
const NOW = Date.UTC(2026, 11, 3, 15, 0);
const wheel = createFocusScope();
function WheelItem({ id }: { id: string }) {
  const item = useFocusItem({ id, onActivate: () => useFixture.setState({ wheelPick: id }) });
  return <Text testID={`wheel-${id}`} {...{ className: `p-2 text-text ${item.ringClassName}` }}>{item.focused ? `${id} (focused)` : id}</Text>;
}
const records = Array.from({ length: 1000 }, (_, index) => ({ id: String(index + 1), label: `Record ${index + 1}` }));

function Fixture() {
  const s = useFixture();
  const query = new URLSearchParams(location.search);
  return <ScrollView style={{ width: "100%" }} contentContainerStyle={{ maxWidth: 720, padding: 16, gap: 24 }}>
    <CalendarMonthGrid label="Delivery date" value={s.date} today="2026-12-03"
      minimumDate={s.min ?? "2026-11-15"} maximumDate={s.max ?? "2027-02-10"} weekStartsOn={query.has("monday") ? 1 : 0}
      onValueChange={date => useFixture.setState({ date })} testID="month"/>
    <Text testID="date-result" {...{className:"text-text"}}>{s.date ? `Chosen: ${s.date}` : "No date chosen"}</Text>

    <Pagination page={s.page} pageSize={s.pageSize} totalCount={1204} pageSizeOptions={[25, 50, 100]}
      locale="en-US" compact={query.has("compact")}
      onPageChange={page => useFixture.setState({ page })}
      onPageSizeChange={pageSize => useFixture.setState({ pageSize, page: 1 })} testID="pager"/>

    <FilterBar count={s.filters.length}
      onAddFilter={() => useFixture.setState(p => ({ added: p.added + 1, filters: [...p.filters, { label: "Owner", value: `Team ${p.added + 1}` }] }))}
      onClearAll={() => useFixture.setState({ filters: [] })} testID="filters">
      {s.filters.map(f => <FilterChip key={f.label + f.value} label={f.label} value={f.value}
        onRemove={() => useFixture.setState(p => ({ filters: p.filters.filter(x => x !== f) }))}/>)}
    </FilterBar>
    <Text testID="filter-result" {...{className:"text-text"}}>{`${s.filters.length} filters`}</Text>
    <FocusScope scope={wheel} focusable testID="wheel">
      <WheelItem id="Camera"/><WheelItem id="Photos"/>
    </FocusScope>
    <Text testID="wheel-result" {...{className:"text-text"}}>{s.wheelPick ? `Opened ${s.wheelPick}` : "Nothing opened"}</Text>

    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      <LinkButton title="Open orders" href="/v2-starter-ports?orders" testID="link-primary"/>
      <LinkButton title="Help center" href="https://example.com/help" target="_blank" variant="secondary" testID="link-external"/>
      <LinkButton title="Read the policy" href="#policy" variant="inline" testID="link-inline"
        onPress={() => useFixture.setState(p => ({ linkPresses: p.linkPresses + 1 }))}/>
    </View>
    <Text testID="link-result" {...{className:"text-text"}}>{`Inline presses: ${s.linkPresses}`}</Text>

    <Collapsible label="Shipping notes" open={s.open} onOpenChange={open => useFixture.setState({ open })} testID="collapsible">
      <TextField label="Note" value={s.note} onChangeText={note => useFixture.setState({ note })}/>
    </Collapsible>

    <Timestamp at={NOW - 2 * 3600_000} now={NOW} format="relative" timeZone="UTC" locale="en-US" testID="relative-time"/>
    <Timestamp at={NOW} format="absolute" timeZone="UTC" locale="en-US" testID="absolute-time"/>

    <MaskedValue label="Card number" mask="•••• 4242" revealedValue={s.revealed ? "4242 4242 4242 4242" : undefined}
      onRevealRequest={() => useFixture.setState({ revealed: true })} onHide={() => useFixture.setState({ revealed: false })}/>

    <Table className="w-full border-collapse" testID="orders-table">
      <TableCaption className="text-left text-sm text-text-muted">Open orders</TableCaption>
      <TableHead>
        <TableRow>
          <TableHeaderCell className="border-b border-border p-2 text-left text-text">Order</TableHeaderCell>
          <TableHeaderCell className="border-b border-border p-2 text-left text-text">Customer</TableHeaderCell>
          <TableHeaderCell className="border-b border-border p-2 text-right text-text">Total</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {[["1042", "Ada Lovelace", "$120.00"], ["1043", "Grace Hopper", "$64.50"]].map(([id, name, total]) =>
          <TableRow key={id}>
            <TableHeaderCell scope="row" className="border-b border-border p-2 text-left text-text">{id}</TableHeaderCell>
            <TableCell className="border-b border-border p-2 text-text">{name}</TableCell>
            <TableCell className="border-b border-border p-2 text-right text-text">{total}</TableCell>
          </TableRow>)}
      </TableBody>
    </Table>

    <Form aria-label="Shipping preferences" onSubmit={()=>useFixture.setState(state=>({submitCount:state.submitCount+1}))}>
      <Fieldset>
        <Legend className="text-text">Delivery contact</Legend>
        <Label htmlFor="shipping-contact" className="text-text">Contact name</Label>
        <TextInput nativeID="shipping-contact" {...{className:"text-text"}}/>
        <FormSubmitButton title="Save delivery" className="text-text"/>
      </Fieldset>
    </Form>
    <Form aria-label="Disabled submission" onSubmit={()=>useFixture.setState(state=>({submitCount:state.submitCount+1}))}>
      <FormSubmitButton title="Unavailable save" disabled/>
    </Form>
    <Text testID="submit-count">{s.submitCount}</Text>
    <Photo image={{src:{src:IMAGE,width:4,height:3}}} alt="Showroom photo" style={{width:120}} testID="showroom-photo"/>
    <Image source="/missing-demo.webp" alt="Unavailable swatch" fallback={<Text {...{className:"text-text"}}>Preview unavailable</Text>} style={{width:120,height:40}}/>
    <Image source={IMAGE} alt="" darkSource={IMAGE} scheme="dark" style={{width:36,height:36}} testID="decorative-image"/>
    <CopyButton value="fixture-order-52" label="Copy order reference" testID="copy-order"/>
    <CopyButton value="fixture-order-53" label="Try copy without access" writeText={()=>false} testID="copy-blocked"/>
    <NotificationPreview appName="Atelier" time="Now" title="Reservation confirmed" body="Your showroom visit is booked."/>
    <YearGrid value={s.year} onChange={year=>useFixture.setState({year})} groupLabel="Choose a decade"
      yearGroupLabel={decade=>"Years in "+decade} minYear={1998} maxYear={2002} step={s.yearStep}
      onStepChange={yearStep=>useFixture.setState({yearStep})}/>
    <Text testID="selected-year" {...{className:"text-text"}}>{s.year??"No year selected"}</Text>
    <CircularProgress label="Import progress" min={10} max={30} value={15}/>
    <CircularProgress label="Upload progress" value={130}/>
    <Timeline label="Order activity" entries={[
      {id:"received", title:"Order received", at:NOW-2*60*60*1000, action:<LinkButton title="Open order event" href="/v2-starter-ports?event" variant="inline"/>},
      {id:"packed", title:"Order packed", at:NOW-60*60*1000, description:"Ready to ship."},
    ]} timestamp={{format:"relative",now:NOW,locale:"en-US",timeZone:"UTC"}}/>
    <Timeline label="No activity" entries={[]} empty={<Text {...{className:"text-text"}}>No activity yet</Text>}/>
    <Checklist label="Release checks">
      <CheckRow label="Archive" result={{kind:"pass"}}/>
      <CheckRow label="Device test" result={{kind:"fail",count:2}} detail="Two targets did not pass."
        action={<LinkButton title="Open failed checks" href="/v2-starter-ports?failed" variant="inline"/>}/>
      <CheckRow label="Headset" result={{kind:"unavailable",reason:"No device"}}/>
    </Checklist>
    <VirtualList label="Recent records" testID="recent-records" style={{height:180}} items={records}
      getKey={item=>item.id} renderItem={item=><Text style={{height:36}} {...{className:"text-text"}}>{item.label}</Text>}/>
    <VirtualList label="No recent records" style={{height:88}} items={records.slice(0,0)}
      getKey={item=>item.id} renderItem={item=><Text>{item.label}</Text>} empty={<Text {...{className:"text-text"}}>No new records</Text>}/>
  </ScrollView>;
}

const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get("theme") ?? "light";
document.documentElement.lang = "en";
if (query.has("rtl")) document.documentElement.dir = "rtl";
AppRegistry.registerComponent("V2StarterPorts", () => Fixture);
AppRegistry.runApplication("V2StarterPorts", { rootTag: document.getElementById("root") });

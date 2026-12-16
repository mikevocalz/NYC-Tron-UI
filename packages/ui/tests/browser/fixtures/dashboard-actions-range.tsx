import {useState} from "react";
import {createRoot} from "react-dom/client";
import {Text, View} from "react-native";
import {RelationshipPicker} from "@nyc-tron/ui/components/data/RelationshipPicker";
import {SortableList, type SortableItem} from "@nyc-tron/ui/components/data/SortableList";
import {UploadManager, type UploadRow} from "@nyc-tron/ui/components/files/UploadManager";
import {CalendarDateRangePicker, type DateRangeValue} from "@nyc-tron/expo-controls/CalendarDateRangePicker";

const people=[{id:"a",label:"Ari"},{id:"b",label:"Bailey"},{id:"c",label:"Casey",disabled:true}];
const initialRows:UploadRow[]=[
  {id:"1",name:"Brief.pdf",status:"failed"},
  {id:"2",name:"Report.csv",status:"uploading",progress:0.62},
];
const presets=[
  {id:"launch",label:"Launch week",value:{start:"2026-10-03",end:"2026-10-10"}},
  {id:"next",label:"Outside bounds",value:{start:"2026-11-03",end:"2026-11-10"}},
];
function App(){
  const [related,select]=useState<readonly string[]>([]);
  const [query,filter]=useState("");
  const [items,reorder]=useState<readonly SortableItem[]>(people);
  const [rows,setRows]=useState(initialRows);
  const [range,setRange]=useState<DateRangeValue>(null);
  return <View style={{padding:16,width:"100%",gap:16}}>
    <RelationshipPicker label="Owners" query={query} onQueryChange={filter}
      options={people.filter(p=>p.label.toLowerCase().includes(query.toLowerCase()))} selectedIds={related}
      maxSelections={1} onSelectionChange={select}/>
    <Text testID="related-ids">{related.join(",")||"None selected"}</Text>
    <SortableList label="Order" items={items} onChange={reorder}/>
    <UploadManager label="Transfers" rows={rows}
      onRetry={id=>setRows(old=>old.map(r=>r.id===id?{...r,status:"queued"}:r))}
      onCancel={id=>setRows(old=>old.map(r=>r.id===id?{...r,status:"canceled"}:r))}
      onRemove={id=>setRows(old=>old.filter(r=>r.id!==id))}/>
    <CalendarDateRangePicker label="Reporting dates" testID="dates" value={range} onChange={setRange}
      minimumDate="2026-10-01" maximumDate="2026-10-31" presets={presets}/>
    <Text testID="range-value">{range?range.start+" / "+range.end:"No range"}</Text>
  </View>;
}
createRoot(document.getElementById("root")!).render(<App/>);

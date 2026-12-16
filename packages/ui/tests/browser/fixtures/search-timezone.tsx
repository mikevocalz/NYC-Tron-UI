import {useState} from "react";
import {createRoot} from "react-dom/client";
import {Text,View} from "react-native";
import {SearchBar} from "@nyc-tron/ui/components/forms/SearchBar";
import {TimezonePicker} from "@nyc-tron/ui/components/forms/TimezonePicker";

const zones=["America/New_York","Europe/London","Asia/Tokyo"];
function App(){
  const [search,setSearch]=useState("");
  const [events,record]=useState<readonly string[]>([]);
  const [zone,setZone]=useState("US/Eastern");
  return <View style={{padding:16,width:"100%",gap:16}}>
    <SearchBar label="Catalog search" value={search} onChangeText={setSearch} debounceMs={250}
      onSearch={query=>record(old=>[...old,query||"clear"])}
      onSubmit={query=>record(old=>[...old,`submit ${query}`])}/>
    <Text testID="search-events">{events.join(" | ")||"No requests"}</Text>
    <TimezonePicker value={zone} onChange={setZone} zones={zones} locale="es"
      formatZoneLabel={zone=>zone==="America/New_York"?"Nueva York":zone}/>
    <Text testID="selected-zone">{zone}</Text>
  </View>;
}
createRoot(document.getElementById("root")!).render(<App/>);

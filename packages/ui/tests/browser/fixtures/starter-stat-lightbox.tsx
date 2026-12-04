import {useState} from "react";
import {createRoot} from "react-dom/client";
import {Text,View} from "react-native";
import {Button} from "@nyc-tron/ui/components/Button";
import {Lightbox} from "@nyc-tron/ui/components/overlays/Lightbox";
import {StatCard} from "@nyc-tron/ui/components/data/StatCard";

const photo=(color:string,width:number,height:number)=>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`;
const images=[
  {src:photo("navy",140,90),width:140,height:90,alt:"Landscape photograph"},
  {src:photo("teal",90,140),width:90,height:140,alt:"Portrait photograph"},
];
function App(){
  const [index,setIndex]=useState<number|null>(null);
  const [closes,setCloses]=useState(0);
  return <View style={{padding:16,width:"100%",gap:12}}>
    <StatCard label="Completed sessions" value={0} unit="sessions" trend="down" change="-2" changeLabel="this week"
      sparkline={<Text>Weekly sparkline</Text>}/>
    <Button title="Open gallery" onPress={()=>setIndex(0)}/>
    <Button title="Open portrait" onPress={()=>setIndex(1)}/>
    <Text>{`Closes: ${closes}`}</Text>
    <Lightbox title="Gallery" open={index!==null} initialIndex={index??0} images={images}
      onClose={()=>{setCloses(n=>n+1);setIndex(null);}}/>
  </View>;
}
createRoot(document.getElementById("root")!).render(<App/>);

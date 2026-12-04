import {createRoot} from "react-dom/client";
import {Text,View} from "react-native";
import {Button} from "@nyc-tron/ui/components/Button";
import {DataTable,type DataTableColumnPriority,type TronColumnDef} from "@nyc-tron/ui/components/data/DataTable";
import {create} from "zustand";

type Item={id:string;name:string;finish:string;stock:string;sku:string};
const rows:Item[]=[{id:"chair",name:"Chair",finish:"Natural ash",stock:"Available",sku:"SKU 123"}];
const col=(accessorKey:keyof Item,header:string):TronColumnDef<Item>=>({
  accessorKey,header,cell:({getValue})=>String(getValue()),
});
const columns:TronColumnDef<Item>[]=[
  col("name","Product"),
  {header:"Details",columns:[col("finish","Finish"),col("stock","Stock"),col("sku","SKU")]},
];
const priorities:Record<string,DataTableColumnPriority>={finish:2,stock:3,sku:4};
const params=new URLSearchParams(location.search);
const useFixture=create<{width:number}>(()=>({width:params.has("cards")?500:639}));
function Fixture(){
  const width=useFixture(s=>s.width);
  return <View style={{width:Math.max(width,440)}}>
    <View style={{flexDirection:"row"}}>
      {[640,759,760,879,880].map(value=><Button key={value} title={String(value)} onPress={()=>useFixture.setState({width:value})}/>)}
    </View>
    <Text testID="destination">{params.get("record")??"No record"}</Text>
    <DataTable data={rows} columns={columns} width={width} getRowId={row=>row.id}
      getColumnPriority={id=>priorities[id]??1}
      getRowHref={row=>"/data-table-priority?record="+row.id}
      getRowLinkLabel={row=>"View "+row.name}
      currentRowId="chair"/>
  </View>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);

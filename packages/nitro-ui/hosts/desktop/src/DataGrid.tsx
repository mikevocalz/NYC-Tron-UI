import {useLayoutEffect, useMemo} from 'react'
import {List, ListDataSource, Text, View, type ListRenderers} from 'nitro-ui-renderer'
import {gridItems, type Row} from './model.ts'

function Cells({values}: {values:readonly string[]}) {
  return <View layout={{flexDirection:'row', padding:8, gap:8}}>
    {values.map((value,index) => <Text key={index} layout={{flex:1}}>{value}</Text>)}
  </View>
}

type Data = {row: Row}
const renderers: ListRenderers<Data> = {row:({item}) => <Cells values={item.data.cells}/>}
export function DataGrid({columns,rows}: {columns:readonly string[], rows:readonly Row[]}) {
  const source = useMemo(() => new ListDataSource<Data>({
    isContentEqualByType:{row:(a,b) => a.data === b.data}
  }),[])
  useLayoutEffect(() => source.replaceData(gridItems(rows,columns.length)),[rows,columns.length,source])
  return <View layout={{flex:1}}>
    <Cells values={columns}/>
    <List dataSource={source} renderers={renderers} layout={{flex:1}}/>
  </View>
}

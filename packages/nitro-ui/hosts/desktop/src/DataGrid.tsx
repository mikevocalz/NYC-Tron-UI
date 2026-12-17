import {Label as Text, usePalette} from './theme.tsx'
import {useLayoutEffect, useMemo} from 'react'
import {List, ListDataSource, View, type ListRenderers} from 'nitro-ui-renderer'
import {prepareListRows, type Row} from './model.ts'

function Cells({values,header=false}: {values:readonly string[],header?:boolean}) {
  return <View layout={{flexDirection:'row', padding:8, gap:8}}>
    {values.map((value,index) => <Text fontWeight={header ? 'semibold' : 'regular'} key={index} layout={{flex:1}}>{value}</Text>)}
  </View>
}

type Data = {row: Row}
const renderers: ListRenderers<Data> = {row:({item}) => <Cells values={item.data.cells}/>}
export function DataGrid({columns,rows}: {columns:readonly string[], rows:readonly Row[]}) {
  const palette = usePalette()
  const source = useMemo(() => new ListDataSource<Data>({
    isContentEqualByType:{row:(a,b) => a.data === b.data}
  }),[])
  useLayoutEffect(() => source.replaceData(prepareListRows(rows,columns.length)),[rows,columns.length,source])
  return <View style={{background:palette.surface}} layout={{flex:1}}>
    <Cells header values={columns}/>
    <List dataSource={source} renderers={renderers} layout={{flex:1}}/>
  </View>
}

import { Select } from "../Select.tsx";
import { useLocalStore } from "../useLocalStore.ts";

export type YearGridStep="decade"|"year";
export interface YearGridProps {
  value:number|null;
  onChange:(year:number)=>void;
  groupLabel:string;
  yearGroupLabel?:(decade:number)=>string;
  minYear:number;
  maxYear:number;
  step:YearGridStep;
  onStepChange?:(step:YearGridStep)=>void;
  className?:string;
}
const decadeOf=(year:number)=>Math.floor(year/10)*10;
const range=(lo:number,hi:number,stride=1)=>Array.from({length:Math.floor((hi-lo)/stride)+1},(_,i)=>lo+i*stride);

/** A two-step year selector. Choosing a decade never sets a year. */
export function YearGrid({value,onChange,minYear,maxYear,step,onStepChange,groupLabel,yearGroupLabel,className}:YearGridProps){
  if(!Number.isInteger(minYear)||!Number.isInteger(maxYear)||minYear<1||maxYear>9999||maxYear<minYear)
    throw new RangeError("YearGrid needs ordered years from 1 to 9999");
  const [picked,store]=useLocalStore<number|null>(()=>null);
  const low=decadeOf(minYear),high=decadeOf(maxYear);
  const selected=value!==null&&Number.isInteger(value)&&value>=minYear&&value<=maxYear?value:null;
  const active=picked!==null&&picked>=low&&picked<=high?picked:selected!==null?decadeOf(selected):low;
  const yearStep=step==="year";
  const label=yearStep?(yearGroupLabel?.(active)??groupLabel):groupLabel;
  const available=yearStep?range(Math.max(minYear,active),Math.min(maxYear,active+9)):range(low,high,10);
  return <Select key={step} label={label} className={className} value={yearStep?(selected===null?"":String(selected)):(picked===null?"":String(active))}
    options={available.map(item=>({value:String(item),label:yearStep?String(item):String(Math.max(item,minYear))+"–"+String(Math.min(item+9,maxYear))}))}
    onValueChange={choice=>{
      const next=Number(choice);
      if(!available.includes(next))return;
      if(yearStep){if(next!==selected)onChange(next);}
      else {store.set(next);onStepChange?.("year");}
    }}/>;
}

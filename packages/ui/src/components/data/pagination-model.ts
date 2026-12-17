/**
 * Page arithmetic for {@linkcode Pagination}. The server or app owns the page
 * and total; this only clamps them and computes the visible row range.
 */
export interface PageWindowInput {
  /** 1-based page the app asked for. */
  page:number;
  /** Rows on a full page. */
  pageSize:number;
  /** Authoritative row count from the data source. */
  totalCount:number;
}
export interface PageWindow {
  /** The page shown, clamped to 1..pageCount. */
  page:number;
  /** At least 1, so an empty result still reads "Page 1 of 1". */
  pageCount:number;
  /** 1-based first row on the page, 0 when there are no rows. */
  first:number;
  /** Last row on the page, 0 when there are no rows. */
  last:number;
  totalCount:number;
  hasPrevious:boolean;
  hasNext:boolean;
}

export function pageWindow({page,pageSize,totalCount}:PageWindowInput):PageWindow{
  if(!Number.isInteger(pageSize)||pageSize<1)throw new RangeError("Pagination needs a whole page size of at least 1");
  if(!Number.isInteger(totalCount)||totalCount<0)throw new RangeError("Pagination needs a whole, non-negative row count");
  const pageCount=Math.max(1,Math.ceil(totalCount/pageSize));
  const requested=Number.isFinite(page)?Math.trunc(page):1;
  const current=Math.min(Math.max(1,requested),pageCount);
  const first=totalCount===0?0:(current-1)*pageSize+1;
  const last=Math.min(totalCount,current*pageSize);
  return {page:current,pageCount,first,last,totalCount,hasPrevious:current>1,hasNext:current<pageCount};
}

export function pageNumberFormatter(locale?:string):(count:number)=>string{
  return typeof Intl!=="undefined"&&typeof Intl.NumberFormat==="function"
    ?new Intl.NumberFormat(locale).format:String;
}

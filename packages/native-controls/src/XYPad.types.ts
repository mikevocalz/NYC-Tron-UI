export interface XYPoint { readonly x:number; readonly y:number }
export interface XYPadProps {
 label:string; x:number; y:number; size?:number; enabled?:boolean;

 /** Native drawing only; the browser build paints with the app's semantic tokens. */
 accentColor?:string;
 /** Native drawing only; the browser build paints with the app's semantic tokens. */
 backgroundColor?:string;
 onPreview?:(value:XYPoint)=>void;
 onCommit:(value:XYPoint)=>void|Promise<unknown>;
 onError?:(error:unknown)=>void;
}

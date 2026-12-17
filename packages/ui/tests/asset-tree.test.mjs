import test from "node:test";
import assert from "node:assert/strict";
import { assetTree, filterAssets } from "../src/components/shell/asset-browser-model.ts";

const entries = [
  { id:"w2", kind:"file", name:"Workshop 2", parentId:"notes", byteLength:12 },
  { id:"w1", kind:"file", name:"Workshop 1", parentId:"notes", byteLength:4 },
  { id:"notes", kind:"folder", name:"Notes", parentId:"root" },
  { id:"cover", kind:"file", name:"Cover", parentId:"root", byteLength:1000 },
  { id:"root", kind:"folder", name:"Gallery" },
  { id:"else", kind:"file", name:"A" },
];
const order = (expanded, sort="name") => assetTree(entries, expanded, sort).visible.map(row=>row.id);
test("asset folders retain child expansion and sort only siblings", () => {
  assert.deepEqual(order(["notes"]), ["root","else"]);
  assert.deepEqual(order(["root"]), ["root","notes","cover","else"]);
  assert.deepEqual(order(["root","notes"]), ["root","notes","w1","w2","cover","else"]);
  assert.deepEqual(order(["root","notes"], "size"), ["root","notes","w2","w1","cover","else"]);
  const { info, visible } = assetTree(entries, ["root"], "name");
  assert.deepEqual(info.get("notes"), { level:2, count:2, position:1, expanded:false });
  assert.deepEqual(info.get("cover"), { level:2, count:2, position:2 });
  assert.equal(visible[1], entries[2]);
  assert.deepEqual(filterAssets(entries, "workshop", "name").map(entry=>entry.id), ["w1","w2"]);
});
test("tree refuses dangling, file and cyclic ancestors, including hidden branches", () => {
  const item = {id:"orphan",kind:"file",name:"Orphan"};
  for (const parentId of ["missing","cover"]) {
    assert.throws(()=>assetTree([...entries,{...item,parentId}],[],"name"),/parent/);
  }
  assert.throws(()=>assetTree(entries.map(entry=>entry.id==="root"?{...entry,parentId:"notes"}:entry),[],"name"), /cycles/);
});
test("deep nested catalogs stay iterative and preserve actual level", () => {
  const chain = Array.from({length:12000}, (_,i)=>({ id:String(i), parentId:i?String(i-1):undefined, name:"Folder", kind:"folder" }));
  assert.equal(assetTree(chain,chain.map(row=>row.id),"name").info.get("11999").level,12000);
});
test("Hermes without Intl sorts numeric filenames in tree and search", () => {
  const intl = globalThis.Intl;
  const files = ["10","002","99999999999999999999","100000000000000000000"].map(id=>({id,name:"Take "+id,kind:"file"}));
  try {
    globalThis.Intl = undefined;
    const flat = filterAssets(files,"take","name");
    assert.deepEqual(flat.map(row=>row.id), ["002","10","99999999999999999999","100000000000000000000"]);
    assert.deepEqual(assetTree(files,[],"name").visible,flat);
  } finally { globalThis.Intl = intl; }
});

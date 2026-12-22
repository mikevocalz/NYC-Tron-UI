import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { normalizeMenuActions,findEnabledMenuAction,enabledMenuLeaves,menuFocusTarget } from "../src/components/menu-model.ts";
test("keyboard traversal skips disabled sections and wraps through enabled leaves",()=>{
 const actions=[{id:"first",title:"First"},{id:"blocked",title:"Blocked",disabled:true},
  {id:"section",title:"Section",subactions:[{id:"last",title:"Last",checked:false}]},
  {id:"hidden",title:"Disabled group",disabled:true,subactions:[{id:"child",title:"Child"}]}];
 assert.deepEqual(enabledMenuLeaves(actions).map(item=>item.id),["first","last"]);
 assert.equal(menuFocusTarget(actions,undefined,"Home"),"first");
 assert.equal(menuFocusTarget(actions,undefined,"End"),"last");
 assert.equal(menuFocusTarget(actions,"first","ArrowDown"),"last");
 assert.equal(menuFocusTarget(actions,"last","ArrowDown"),"first");
 assert.equal(menuFocusTarget(actions,"first","ArrowUp"),"last");
 assert.equal(menuFocusTarget(actions,"removed","ArrowDown"),"first");
 assert.equal(menuFocusTarget(actions,"removed","ArrowUp"),"last");
 assert.equal(menuFocusTarget(actions,"first","Enter"),undefined);
 assert.equal(menuFocusTarget([],undefined,"Home"),undefined);
 assert.equal(menuFocusTarget([{id:"x",title:"X",disabled:true}],undefined,"End"),undefined);
});
test("native menu tree retains disabled, destructive and checked states",()=>{
 const actions=[{id:"edit",title:"Edit"},{id:"remove",title:"Remove",destructive:true,disabled:true},
 {id:"pin",title:"Pin",checked:true},{id:"share",title:"Share",
  subactions:[{id:"sms",title:"Message"}]}];
 const result=normalizeMenuActions(actions);
 assert.equal(result[1].attributes.destructive,true);
 assert.equal(result[1].attributes.disabled,true);
 assert.equal(result[2].state,"on");
 assert.equal(result[3].subactions[0].id,"sms");
 assert.equal(findEnabledMenuAction(actions,"remove"),undefined);
 assert.equal(findEnabledMenuAction(actions,"sms").title,"Message");
});
test("duplicate, missing or cyclic action IDs are rejected before native render",()=>{
 assert.throws(()=>normalizeMenuActions([{id:"a",title:"A"},{id:"a",title:"B"}]),/ID/);
 assert.throws(()=>normalizeMenuActions([{id:"a",title:""}]),/title/);
 assert.throws(()=>normalizeMenuActions([{id:"a",title:"A",subactions:[
  {id:"b",title:"B",subactions:[{id:"c",title:"C",subactions:[
   {id:"d",title:"D",subactions:[{id:"e",title:"E",subactions:[{id:"f",title:"F"}]}]}
  ]}]}
 ]}]),/four levels/);
});
test("native menu is iOS/Android Expo component and web has active fallback",()=>{
 const base=resolve("packages/expo-controls/src/components");
 const native=readFileSync(resolve(base,"NativeActionMenu.native.tsx"),"utf8");
 const web=readFileSync(resolve(base,"NativeActionMenu.web.tsx"),"utf8");
 assert.match(native,/from "@expo\/ui\/community\/menu"/);
 assert.match(native,/onPressAction/);
 // Web, QNX and Marathon draw the shared CommandPopover through the action adapter.
 assert.match(web,/from "@nyc-tron\/ui\/components\/overlays\/CommandPopover"/);
 assert.match(web,/const items=menuActionsToCommandItems\(actions\);/);
 assert.doesNotMatch(web,/<Modal\b/);
 assert.doesNotMatch(web,/@expo\/ui\/community\/menu/);
});
test("dropdown caption names the picker for screen readers on every platform",()=>{
 const base=resolve("packages/expo-controls/src/components");
 const native=readFileSync(resolve(base,"NativeDropdown.native.tsx"),"utf8");
 const web=readFileSync(resolve(base,"NativeDropdown.tsx"),"utf8");
 // iOS: SwiftUI Picker carries the label.
 assert.match(native,/<SwiftUIPicker label=\{label\}/);
 // Android: the exposed-dropdown anchor field carries it as contentDescription.
 assert.match(native,/semantics\(\{contentDescription:hint\?label\+"\. "\+hint:label\}\)/);
 // Headed groups: SwiftUI Section on iOS, heading rows and dividers in the Material menu.
 assert.match(native,/<SwiftUISection key=\{"group:"\+index\} title=\{group\.heading\}>/);
 assert.match(native,/<HorizontalDivider key=\{"divider:"\+index\}\/>/);
 assert.match(native,/style=\{\{typography:"labelLarge"\}\}/);
 // Web: grouped choices fall back to the kit's grouped listbox.
 assert.match(web,/if\(groups!==undefined\)return <Select /);
 // The visible caption is not announced a second time on native.
 assert.match(native,/<Text accessibilityElementsHidden importantForAccessibility="no"/);
 // Web: the caption names the group around the <select>.
 assert.match(web,/role="group" aria-label=\{label\}/);
 const pkg=JSON.parse(readFileSync(resolve("packages/expo-controls/package.json"),"utf8"));
 assert.equal(pkg.exports["./NativeDropdown"]["react-native"],"./dist/components/NativeDropdown.native.js");
 assert.equal(pkg.exports["."]["react-native"],"./dist/index.native.js");
});


test("SwiftUI popover edges follow the usable-region placement side",async()=>{
 const {swiftUIPopoverEdges}=await import("../src/components/NativePopover.types.ts");
 assert.deepEqual(swiftUIPopoverEdges("below"),{attachmentAnchor:"bottom",arrowEdge:"top"});
 assert.deepEqual(swiftUIPopoverEdges("above"),{attachmentAnchor:"top",arrowEdge:"bottom"});
 assert.deepEqual(swiftUIPopoverEdges("overlap"),{attachmentAnchor:"bottom",arrowEdge:"none"});
});
test("popover renders real SwiftUI/Compose surfaces natively and placePopover on web",()=>{
 const base=resolve("packages/expo-controls/src/components");
 const native=readFileSync(resolve(base,"NativePopover.native.tsx"),"utf8");
 const web=readFileSync(resolve(base,"NativePopover.web.tsx"),"utf8");
 const types=readFileSync(resolve(base,"NativePopover.types.ts"),"utf8");
 assert.match(native,/import \{ Popover, RNHostView as SwiftUIHostView, Spacer \} from "@expo\/ui\/swift-ui"/);
 assert.match(native,/<Popover isPresented=\{open\}/);
 assert.match(native,/import \{ Box, DropdownMenu, RNHostView as ComposeHostView \} from "@expo\/ui\/jetpack-compose"/);
 assert.match(native,/<DropdownMenu expanded=\{open\} onDismissRequest=\{\(\)=>change\(false\)\}>/);
 assert.match(native,/placePopover\(anchor,usableRegions,width,maxHeight\)/);
 // Trigger form: the native anchor sits over the measured trigger.
 assert.match(native,/useTriggerAnchor\(open,props\.scope,/);
 assert.match(native,/renderPopoverTrigger\(trigger,popoverTriggerState\(open,onOpenChange\)\)/);
 // Web is the kit's AnchoredPopover, which places itself with placePopover.
 assert.match(web,/from "@nyc-tron\/ui\/components\/overlays\/AnchoredPopover"/);
 assert.doesNotMatch(web,/@expo\/ui/);
 const anchored=readFileSync(resolve("packages/ui/src/components/overlays/AnchoredPopover.tsx"),"utf8");
 assert.match(anchored,/placePopover\(anchor,usableRegions,width,maxHeight\)/);
 // One cross-platform contract: no per-platform option bags.
 const shared=readFileSync(resolve("packages/ui/src/components/overlays/anchored-popover-types.ts"),"utf8");
 for(const source of [types,shared])assert.doesNotMatch(source,/\b(ios|android)\??:/);
 assert.match(shared,/readonly anchor:Rect2D;/);
 assert.match(shared,/readonly usableRegions:readonly Rect2D\[\];/);
 assert.match(shared,/readonly trigger:ReactNode\|\(\(state:PopoverTriggerState\)=>ReactNode\);/);
});
test("tooltip: Compose TooltipBox on Android, accessibilityHint only on iOS, delayed hover/focus on web",async()=>{
 const base=resolve("packages/expo-controls/src/components");
 const native=readFileSync(resolve(base,"Tooltip.native.tsx"),"utf8");
 const web=readFileSync(resolve(base,"Tooltip.web.tsx"),"utf8");
 const types=readFileSync(resolve(base,"Tooltip.types.ts"),"utf8");
 assert.match(native,/<TooltipBox enableUserInput=\{!disabled\}/);
 assert.match(native,/if\(Platform\.OS!=="android"\)return <>\{anchor\}<\/>;/);
 assert.match(types,/iOS: there is no touch tooltip/);
 assert.match(web,/onPointerEnter=.*enter\("hover"\)/);
 assert.match(web,/onFocus=.*enter\("focus"\)/);
 assert.match(web,/addEventListener\("keydown",onKeyDown,true\)/);
 assert.match(web,/role="tooltip"/);
 const {validateTooltipLabel}=await import("../src/components/Tooltip.types.ts");
 assert.equal(validateTooltipLabel("  Save  "),"Save");
 assert.throws(()=>validateTooltipLabel(" "),/label/);
});
test("web overlays cycle Tab inside and restore focus to the opener",()=>{
 const base=resolve("packages/expo-controls/src/components");
 // The action menu delegates its keyboard and focus return to CommandPopover.
 const menu=readFileSync(resolve(base,"NativeActionMenu.web.tsx"),"utf8");
 assert.match(menu,/<CommandPopover /);
 assert.match(menu,/initialFocus=\{initialFocus\}/);
 const popover=readFileSync(resolve("packages/ui/src/components/overlays/CommandPopover.tsx"),"utf8");
 assert.match(popover,/key==="Tab"\)target=cycleFocusTarget/);
 assert.match(popover,/useRestoreFocus\(visible&&available\)/);
});
test("new subpaths resolve to emitted native and web files",()=>{
 const pkg=JSON.parse(readFileSync(resolve("packages/expo-controls/package.json"),"utf8"));
 for(const name of ["NativePopover","Tooltip","NativeSliderField","NativeSplitButton","ContextMenu"]){
  assert.equal(pkg.exports["./"+name]["react-native"],"./dist/components/"+name+".native.js");
  assert.equal(pkg.exports["./"+name].browser,"./dist/components/"+name+".web.js");
  assert.equal(pkg.exports["./"+name].default,"./dist/components/"+name+".web.js");
  assert.equal(pkg.exports["./"+name].types,"./dist/components/"+name+".web.d.ts");
 }
 // Release tarballs cannot resolve siblings from npm, so the kit is a peer.
 assert.equal(pkg.peerDependencies["@nyc-tron/ui"],"workspace:^");
});
test("every component subpath's types file declares the component, not only its props",()=>{
 const pkg=JSON.parse(readFileSync(resolve("packages/expo-controls/package.json"),"utf8"));
 for(const name of ["NativeDropdown","NativeActionMenu","NativePopover","Tooltip","NativeSliderField","NativeSplitButton","NativeContextMenu"]){
  const src=pkg.exports["./"+name].types.replace("./dist/","packages/expo-controls/src/").replace(/\.d\.ts$/,".tsx");
  assert.match(readFileSync(resolve(src),"utf8"),new RegExp("export function "+name+"\\("),name);
 }
 // The older ContextMenu subpath and name stay as a deprecated alias of NativeContextMenu.
 assert.equal(pkg.exports["./NativeContextMenu"].types,"./dist/components/NativeContextMenu.web.d.ts");
 assert.equal(pkg.exports["./NativeContextMenu"]["react-native"],"./dist/components/NativeContextMenu.native.js");
 for(const file of ["ContextMenu.web.tsx","ContextMenu.native.tsx"])
  assert.match(readFileSync(resolve("packages/expo-controls/src/components",file),"utf8"),
   /@deprecated Use `NativeContextMenu`[^]*export const ContextMenu:typeof NativeContextMenu=NativeContextMenu;/,file);
});
test("Select resolves to the platform picker on native and the token combobox on web",()=>{
  const pkg=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
  const entry=pkg.exports["./Select"];
  assert.equal(entry["react-native"],"./dist/components/Select.native.js");
  assert.equal(entry.browser,"./dist/components/Select.web.js");
  const native=readFileSync(new URL("../src/components/Select.native.tsx",import.meta.url),"utf8");
  assert.match(native,/<NativeDropdown /);
  // Placeholder and per-row disabled states keep the token combobox.
  assert.match(native,/if\(!declared\|\|lockedRow\|\|unstyled\|\|triggerClassName!==undefined\)return <TokenSelect/);
  const web=readFileSync(new URL("../src/components/Select.web.tsx",import.meta.url),"utf8");
  assert.match(web,/from "@nyc-tron\/ui\/components\/Select"/);
});
test("NativeSliderField commits when the OS reports the drag ended and steps map to Compose stops",async()=>{
 const {composeSteps}=await import("../src/components/NativeSliderField.types.ts");
 assert.equal(composeSteps(0,100,1),99);
 assert.equal(composeSteps(0,1,0.25),3);
 assert.equal(composeSteps(0,1,0.3),0);
 assert.equal(composeSteps(0,100000,1),0);
 assert.throws(()=>composeSteps(1,0,1),RangeError);
 const native=readFileSync(resolve("packages/expo-controls/src/components/NativeSliderField.native.tsx"),"utf8");
 assert.match(native,/onEditingChanged=\{editing=>\{if\(!editing\)finish\(\);\}\}/);
 assert.match(native,/onValueChangeFinished=\{finish\}/);
 assert.match(native,/semantics\(\{contentDescription:label\}\)/);
 assert.match(native,/label=\{<SwiftUIText>\{label\}<\/SwiftUIText>\}/);
});
test("menu actions adapt to the shared CommandMenuItem model",async()=>{
 const {menuActionsToCommandItems}=await import("../src/components/menu-model.ts");
 const items=menuActionsToCommandItems([
  {id:"edit",title:"Edit"},
  {id:"view",title:"View",subactions:[{id:"grid",title:"Grid",checked:true},{id:"more",title:"More",subactions:[{id:"rulers",title:"Rulers",checked:false}]}]},
  {id:"danger",title:"Danger",disabled:true,subactions:[{id:"delete",title:"Delete",destructive:true}]},
 ]);
 assert.deepEqual(items,[
  {id:"edit",label:"Edit"},
  {id:"grid",label:"Grid",checked:true,section:"View"},
  {id:"rulers",label:"Rulers",checked:false,section:"View › More"},
  {id:"delete",label:"Delete",disabled:true,danger:true,section:"Danger"},
 ]);
 assert.throws(()=>menuActionsToCommandItems([{id:"x",title:""}]),/title/);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  createSpatialPrompt, isAllowedSpatialAction, MAX_SPATIAL_RESPONSE_CHARS,
  parseSpatialResponse,
} from "../src/spatial-schema.ts";

const panel = (id, children) => `SpatialPanel("${id}", "Profile", "world", 1.2, 0.8, 2, [${children}])`;
const program = (children) => `root = Root([${panel("profile", children)}])`;
const chunks = [
  'root = Root([profile])\n',
  'profile = SpatialPanel("profile","Profile","world",1.2,0.8,2,[portrait, note, interact])\n',
  'portrait = Image("portrait","ranger-image","Profile portrait")\n',
  'note = Text("caption","Ready ',
  '🌍")\n',
  'interact = SpatialAction("dismiss","Close","close-panel","profile","close")\n',
];

test("real OpenUI parser materializes stable panels and keyed leaves as chunks arrive", () => {
  const results = chunks.map((_, index) => parseSpatialResponse(chunks.slice(0, index + 1).join(""), true));
  assert.deepEqual(results[0].panels, []);
  assert.equal(results[1].panels[0].id, "profile");
  assert.deepEqual(results[1].panels[0].children, []);
  assert.deepEqual(results[2].panels[0].children, [
    { type:"Image", key:"portrait", assetId:"ranger-image", alt:"Profile portrait" },
  ]);
  assert.equal(results[4].panels[0].children[1].text, "Ready 🌍");
  assert.equal(results[5].complete, false);
  const done = parseSpatialResponse(chunks.join(""), false);
  assert.equal(done.valid, true);
  assert.equal(done.complete, true);
  assert.deepEqual(done.panels, results[5].panels);
});

test("all spatial leaf types materialize validated data without execution", () => {
  const source = program([
    'Text("one","Hello")',
    'Metric("two","Energy","90%")',
    'Badge("three","OK","success")',
    'ActionButton("four","Review","review")',
    'SpatialAction("five","Pin","pin-panel","profile","pin")',
    'Image("six","portrait","Portrait")',
    'ImageGallery("seven",["left","right"],"Two views")',
    'Model3D("eight","engine","Engine")',
    'Video("nine","briefing","Briefing")',
    'Chart("ten","Readout",[-3,0,7],["A","B","C"])',
    'Map("eleven","tactical-map","Locations")',
    'Volume("twelve","volumetric-asset","Volume")',
  ].join(","));
  const done = parseSpatialResponse(source, false);
  assert.equal(done.complete, true);
  assert.deepEqual(done.panels[0].children.map(x => x.type),
    ["Text","Metric","Badge","ActionButton","SpatialAction","Image","ImageGallery","Model3D","Video","Chart","Map","Volume"]);
});

test("streaming never enables actions, even with valid completed text injected midstream", () => {
  const source = chunks.join("");
  const partial = parseSpatialResponse(source, true);
  assert.equal(isAllowedSpatialAction("close-panel", ["close-panel"], partial.complete), false);
  const done = parseSpatialResponse(source, false);
  assert.equal(isAllowedSpatialAction("close-panel", ["close-panel"], done.complete), true);
  assert.equal(isAllowedSpatialAction("close-panel", [], done.complete), false);
  assert.equal(isAllowedSpatialAction("https://evil.example", ["https://evil.example"], true), false);
  assert.equal(isAllowedSpatialAction({id:"close-panel"}, ["close-panel"], true), false);
});

test("invalid completed programs have no panels and cannot enable actions", () => {
  const invalid = [
    "",
    'root = Root([not-defined])',
    'root = Root([SpatialPanel("a","A","world",1,1,2,[])',
    program('Image("x","https://evil.example/image","x")'),
    program('Image("x","../secret","x")'),
    program('Unknown("x")'),
    program('Chart("x","Chart",[1,2],["A"])'),
    program('ImageGallery("x",["one","one"],"Duplicate")'),
    program('SpatialAction("x","Pin","https://evil.example","profile","pin")'),
    program('SpatialAction("x","Pin","pin","profile","execute")'),
    program('Text("same","A"),Text("same","B")'),
    `root = Root([${panel("profile","")},${panel("profile","")}])`,
    'root = Root([SpatialPanel("a","A","invalid",1,1,2,[])])',
    'root = Root([SpatialPanel("a","A","world",0.2,1,2,[])])',
    'root = Root([SpatialPanel("a","A","world",1,5,2,[])])',
    'root = Root([SpatialPanel("a","A","world",1,1,7,[])])',
    program('Text("x","' + "x".repeat(2001) + '")'),
    program(Array.from({length:17}, (_,i) => `Text("t-${i}","x")`).join(",")),
    'root = Root([' + Array.from({length:9},(_,i)=>panel("p-"+i,"")).join(",") + '])',
    program('Text("x","ok")') + '\nq = Query("remote")',
    program('Text("x","ok")') + '\nm = Mutation("remote")',
    '$x = "name"\n' + program('Text("x",$x)'),
    "x".repeat(MAX_SPATIAL_RESPONSE_CHARS+1),
  ];
  for (const source of invalid) {
    const result = parseSpatialResponse(source, false);
    assert.equal(result.valid, false, source.slice(0,100));
    assert.equal(result.complete, false);
    assert.deepEqual(result.panels, []);
  }
});

test("unsafe dynamic declarations are rejected even during streaming", () => {
  const source = program('Image("x","portrait","Portrait")');
  for (const suffix of ['\nq = Query("remote")','\nm = Mutation("remote")','\n$x = "anything"']) {
    assert.equal(parseSpatialResponse(source+suffix,true).valid, false);
  }
  assert.deepEqual(parseSpatialResponse('',true), {panels:[],valid:true,complete:false});
});

test("every prefix including split surrogate pairs stays noninteractive; complete parses", () => {
  const source = chunks.join("");
  for (let i=0;i<source.length;i++) {
    const result = parseSpatialResponse(source.slice(0,i),true);
    assert.equal(result.complete,false);
    assert.equal(isAllowedSpatialAction("close-panel",["close-panel"],result.complete),false);
  }
  assert.equal(parseSpatialResponse(source,false).complete,true);
});

test("prompt uses shared vocabulary and filters untrusted catalog ID syntax", () => {
  const prompt = createSpatialPrompt({
    allowedAssetIds:["ranger-image","https://evil.example"], allowedActionIds:["close-panel","run();"]
  });
  for(const name of ["SpatialPanel","ImageGallery","Model3D","Video","Chart","Map","SpatialAction","Volume","ranger-image","close-panel"]) assert.match(prompt,new RegExp(name));
  assert.doesNotMatch(prompt,/evil\.example|run\(\);/);
  assert.match(createSpatialPrompt(), /no host-approved assets/);
});

test("strict static source gate rejects upstream recovery of duplicate assignments or unsupported syntax", () => {
  const root = 'root = Root([])';
  const invalid = [
    root + '\nroot = Root([])',
    root + '\nx = Unknown("unknown")',
    root + '\nx = Text("x","ok")',
    root + '\nhello nonsense',
    root + '\nhello',
    root + ' trailing prose',
    root + ' @',
    root + ' ;',
    root + '\n🤔',
    root + '\n// this is not a component declaration',
    'root = Root([a])\na = SpatialPanel("a","A","world",1,1,2,[])\na = SpatialPanel("a","B","world",1,1,2,[])',
    'root = Root([null])',
    'root = Root([true])',
    'root = Root([false])',
    program('Text("x","valid") @'),
    program('Text("x","valid"),'),
    program('Text("x","valid")+Text("y","also valid")'),
    program('Text("x","unterminated)'),
    program('Chart("x","Numbers",[1e2],["A"])'),
  ];
  for (const source of invalid) {
    const result = parseSpatialResponse(source, false);
    assert.equal(result.valid, false, source);
    assert.deepEqual(result.panels, []);
    assert.equal(result.complete, false);
  }
  for (const source of invalid.slice(0,2).concat(invalid.slice(3,4),invalid.slice(5,12))) {
    assert.equal(parseSpatialResponse(source, true).valid, false, source);
  }
});

test("recognized prefix keeps previous resolved panels while holding a truncated statement", () => {
  const start = chunks.slice(0,3).join("");
  const expected = parseSpatialResponse(start,true);
  for (const suffix of ['note = Text("cap','note = Text("caption","First \\', 'note = Text("caption","First \\u00', 'note = Text("caption",']) {
    assert.deepEqual(parseSpatialResponse(start+suffix,true),expected,suffix);
    assert.equal(parseSpatialResponse(start+suffix,false).valid,false);
  }
  assert.equal(parseSpatialResponse(start+'note = Text("caption","done")\ninteract = Text("extra","ok")',false).valid,true);
});

test("spatial action target must belong to the response or exact host-approved panel set", () => {
  const action = program('SpatialAction("dismiss","Close","close-panel","other-panel","close")');
  assert.equal(parseSpatialResponse(action,false).valid,false);
  assert.equal(parseSpatialResponse(action,false,["not-other-panel"]).valid,false);
  assert.equal(parseSpatialResponse(action,true).panels[0].children.length,0);
  assert.equal(parseSpatialResponse(action,true,["other-panel"]).panels[0].children.length,1);
  assert.equal(parseSpatialResponse(action,false,["other-panel"]).complete,true);
  const two = `root = Root([${panel("current",'SpatialAction("dismiss","Close","close-panel","other-panel","close")')}, ${panel("other-panel","")}])`;
  assert.equal(parseSpatialResponse(two,false).complete,true);
});

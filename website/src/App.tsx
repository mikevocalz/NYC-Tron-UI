import {storyId} from './story-id.mjs';
import {version as sourceVersion} from "../../packages/ui/package.json";
import React, { useEffect, useRef } from 'react';
import { samples } from './samples.mjs';
import { Fixture, useValue } from './Fixtures';

import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { InlineFrame, PictureImage } from '../../packages/ui/src/components/html/Document.web';
import { Input, Page, Page as View, Text, Header, Main, Footer, Nav, Aside, Article, Section, Heading, Paragraph, Link } from '../../packages/ui/src/components/html/semantic.web';
import { Button } from '../../packages/ui/src/components/Button';
import { Card } from '../../packages/ui/src/components/Card';
import { TextField } from '../../packages/ui/src/components/TextField';
import { NavigationRail, RailLayout } from '../../packages/ui/src/components/NavigationRail';

const base = new URL('.', import.meta.url).pathname.slice(0,-1);
const routePath=()=>location.pathname.slice(base.length)||'/';
const state=createStore<any>(()=>({route:routePath(),query:'',index:null,detail:null,status:'loading',error:'',presses:0,draft:'',selected:'overview'}));
const select=(f:any)=>useStore(state,f);
function go(href:string,e?:any){if(e?.metaKey||e?.ctrlKey)return;e?.preventDefault?.();history.pushState({},'',base+href);state.setState({route:href,detail:null,status:'loading',error:''});window.scrollTo(0,0);}
function A({href,children,...rest}:any){return <Link {...rest} href={href.startsWith('/')?base+href:href} onPress={(e:any)=>href.startsWith('/')?go(href,e):undefined}>{children}</Link>}
function Code({children}:any){return <Text selectable className="code" style={{fontFamily:'monospace',whiteSpace:'pre-wrap'} as any}>{children}</Text>}
function Badge({children}:any){return <Text className="badge">{children}</Text>}
function Demo({name}:any){const presses=select((s:any)=>s.presses),draft=select((s:any)=>s.draft),selected=select((s:any)=>s.selected);const items=[{id:'overview',label:'Overview'},{id:'details',label:'Details'},{id:'disabled',label:'Disabled',disabled:true}];const rail=<NavigationRail edge="left" unstyled items={items} selectedId={selected} onSelectionChange={v=>state.setState({selected:v})} />;return <View className="demo" testID="component-demo">
{name==='Button'?<><Button testID="docs-demo-button" title="Try Button" onPress={()=>state.setState({presses:presses+1})}  /><Paragraph aria-live="polite" data-testid="press-result">Pressed {presses} {presses===1?'time':'times'}</Paragraph><Button title="Disabled" disabled/><Button title="Loading" loading/></>:null}
{Object.hasOwn(samples,name)?<Fixture name={name}/>:null}
{name==='Card'?<Card unstyled style={{padding:20,borderWidth:1,borderColor:'#b2c0d2',borderRadius:12}}><Heading level={3}>App-owned content</Heading><Paragraph>Card groups content. Your app owns the theme and the actions.</Paragraph></Card>:null}
{name==='TextField'?<><TextField id="docs-field" label="Project name" value={draft} onChangeText={v=>state.setState({draft:v})} helperText="Your draft stays while this page resizes."/><TextField id="docs-field-error" label="Invalid project" value="" errorText="Enter a project name."/><TextField id="docs-field-disabled" label="Read-only project" value="Library" editable={false}/></>:null}
{name==='NavigationRail'?<>{rail}<Paragraph aria-live="polite">Selected: {selected}</Paragraph></>:null}
{(name==='NavigationShell'||name==='RailLayout')?<RailLayout edge="left" rail={rail}><Card unstyled style={{padding:20}}><Heading level={3}>{selected==='overview'?'Overview':'Details'}</Heading><Paragraph>Content is independent of navigation policy. This isolated fixture does not choose an app shell from viewport width.</Paragraph></Card></RailLayout>:null}
</View>}
function Props({variants}:any){return <>{variants.map((v:any,i:number)=><Section key={i} className="contract"><Heading level={3}>{variants.length>1?`Declaration variant ${i+1}`:'Props'}</Heading><Paragraph className="muted">Generated from {v.snapshot}; defaults are shown only when declared. Inherited contracts remain linked below.</Paragraph><View role="table" aria-label="Component props" tabIndex={0} className="props"><View role="row" className="prop-row prop-head"><Text role="columnheader">Prop</Text><Text role="columnheader">Type</Text><Text role="columnheader">Required</Text></View>{v.props.map((p:any)=><View key={p.name} role="row" className="prop-row"><Text role="cell" className="mono">{p.name}</Text><Text role="cell" className="mono prop-type">{p.type}</Text><Text role="cell">{p.variant?'Variant':p.required?'Yes':'No'}</Text></View>)}</View>{v.inherited.length?<Section className="inherited"><Heading level={4}>Referenced contracts</Heading>{v.inherited.map((p:any,j:number)=><Paragraph key={j}><Code>{p.type}</Code> — {p.reason}. <A href={'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/'+v.snapshot}>Read the pinned declaration snapshot</A>.</Paragraph>)}</Section>:null}<Heading level={4}>Public declaration</Heading><Code>{v.signatures.join('\n')}</Code></Section>)}</>}
// Keep identifiers intact for copying and assistive technology while
// allowing a narrow heading to wrap at the boundaries of its name.
function ComponentTitle({symbol}:{symbol:string}) {
  const words = symbol.split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/);
  return <Heading level={1} className="component-title" aria-label={symbol} dir="ltr">
    {words.map((word, i) => <Text key={i}>{word}</Text>)}
  </Heading>;
}
function buttonExample(variant:string){
  const props:Record<string,string>={
    default:'title="Save changes"',secondary:'title="Cancel" variant="secondary"',
    danger:'title="Delete" variant="danger"',ghost:'title="Skip" variant="ghost"',
    small:'title="Save changes" size="sm"',large:'title="Save changes" size="lg"',
    disabled:'title="Save changes" disabled',loading:'title="Saving" loading',
    'with-icon':'title="Add item" icon={<Text accessible={false}>＋</Text>}',
  };
  return `import { Button } from "@nyc-tron/ui/components/Button";
${variant==='with-icon'?'import { Text } from "react-native";\n':''}
export default function Example() {
  return <Button ${props[variant]} onPress={() => {}} />;
}`;
}

function StoryPanel({component:c}:any){
  const [variant,setVariant]=useValue('default');
  const [dark,setDark]=useValue(false);
  const [phone,setPhone]=useValue(false);
  const [neon,setNeon]=useValue(false);
  const [reduced,setReduced]=useValue(false);
  const [code,setCode]=useValue(false);
  const [revision,setRevision]=useValue(0);
  const reset=()=>{
    setVariant('default'); setPhone(false); setDark(false);
    setNeon(false); setReduced(false); setRevision(revision+1);
  };
  const id=storyId(c)+'--'+variant;
  const desktop=['@nyc-tron/macos-appkit','@nyc-tron/windows-fluent-fabric'].includes(c.package);
  const storybook=base+'/storybook/';
  const action=(label:string,active:boolean,onPress:()=>void)=>
    <Button unstyled key={label} aria-pressed={active} className={active?'chosen':'option'} onPress={onPress} title={label}/>;
  return <Section className="story-panel">
    <View className="lab-title"><Heading level={2}>{desktop?'Native capture':'Playground'}</Heading>
      <Link href={storybook+'?path=/story/'+id} target="_blank" rel="noopener noreferrer">Open in Storybook →</Link></View>
    <View className="story-shell">
      <View className="choices">
        {action('Preview',!code,()=>setCode(false))}
        {action('Code',code,()=>setCode(true))}
        {!code&&<>
          {!desktop&&action('Dark',dark,()=>setDark(!dark))}
          {!desktop&&action('Neon',neon,()=>setNeon(!neon))}
          {!desktop&&action('Reduce motion',reduced,()=>setReduced(!reduced))}
          {action('Phone width',phone,()=>setPhone(!phone))}
          <Button unstyled onPress={reset} title="Reset"/>
        </>}
      </View>
      {!code&&storyId(c)==='tron-ui-button'&&<View className="choices variants">
        {['default','secondary','danger','ghost','small','large','disabled','loading','with-icon'].map(v=>action(v.replace('-',' '),v===variant,()=>setVariant(v)))}
      </View>}
      <View className={code?'hidden':'story-canvas'}>
        <InlineFrame key={revision} title={c.symbol+' Storybook preview'} loading="lazy"
          style={{maxWidth:phone?375:'100%'}}
          src={storybook+'iframe.html?viewMode=story&id='+id+'&globals=theme:'+(dark?'dark':'light')+
            ';preset:'+(neon?'neon':'classic')+';motion:'+(reduced?'reduced':'system')}/>
      </View>
      {code&&<Snippet source={storyId(c)==='tron-ui-button'?buttonExample(variant):c.example.code}/>}
    </View>
  </Section>
}
function Verification({id}:{id:string}) {
  const report=select((s:any)=>s.index?.coverage);
  if(!report) return null;
  const row=report.rows[id];
  return <Section>
    <Heading level={2}>Test results</Heading>
    <Badge>{row.label}</Badge>
    <Paragraph>Revision {report.revision.slice(0,8)} · <A href="/testing/">Browse test coverage</A></Paragraph>
    {!row.results.length && <Paragraph>No test results for this import accompanied this build.</Paragraph>}
    {row.results.map((r:any)=><Paragraph key={r.target+r.check}>
      <A href={r.runUrl}>{report.targets[r.target]} · {r.check}</A> · {r.device} · {r.status}
    </Paragraph>)}
    <Paragraph className="muted">Open in the baseline audit · {row.open.join(', ') || 'None'}</Paragraph>
  </Section>
}

function Testing({index,components}:any) {
  if(!index) return <Paragraph>Loading results…</Paragraph>;
  const report=index.coverage;
  const rows=Object.values(report.rows) as any[];
  const tested=rows.filter(r=>r.results.length).length;
  return <>
    <Heading level={1}>Test coverage</Heading>
    <Paragraph className="intro">{tested} of {rows.length} public imports have results for revision {report.revision.slice(0,8)}.</Paragraph>
    <Paragraph>Counts include passes and failures. A zero means this build has no results for that target. Each alias needs its own evidence.</Paragraph>
    <View className="platform-list">{Object.entries(report.targets).map(([key,name]:any)=>
      <Paragraph key={key}><Text>{name}</Text><Badge>{report.counts[key]} / {rows.length}</Badge></Paragraph>)}</View>
    {Object.entries(report.unavailable).map(([key,r]:any)=><Paragraph key={key}>
      <A href={r.runUrl}>{report.targets[key]} workflow · {r.reason}</A> · No results imported.
    </Paragraph>)}
    <Paragraph>Full coverage requires all checks on the tracked targets and a closed audit. Checks include rendering, interaction, visuals, accessibility, performance, adaptive layout and input.</Paragraph>
    <Paragraph>TV and wearable runtimes remain outside this matrix.</Paragraph>
    <Heading level={2}>Earlier runs</Heading>
    {report.history.map((r:any)=><Paragraph key={r.sourceCommit+r.surface}>
      <A href={r.jobUrl??'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/docs/library/evidence.json'}>{r.surface} · {r.execution}</A> · {r.sourceCommit.slice(0,8)}
    </Paragraph>)}
    {['macos','windows'].map(key=><Paragraph key={key}>
      <A href={report.desktop[key+'-run']}>{report.targets[key]} · {report.desktop.measured}</A> · {rows.filter(r=>r.desktop[key]==='supported').length} supported imports.
      {' '}Excluded from that run’s support list · {index.components.filter((c:any)=>report.rows[c.id].desktop[key]==='struck').map((c:any)=>c.symbol).join(', ')}
    </Paragraph>)}
    <Heading level={2}>Results by import</Heading>
    <Paragraph>Use component search to filter these {components.length} results.</Paragraph>
    <View className="catalog-grid">{components.map((c:any)=><Section key={c.id}>
      <Heading level={3}><A href={`/components/${c.slug}/`}>{c.symbol}</A></Heading>
      <Paragraph className="muted">{c.importPath}</Paragraph>
      <Badge>{report.rows[c.id].label}</Badge>
    </Section>)}</View>
  </>
}

function ComponentPage({component:c}:any){return <><Paragraph className="eyeline">{c.category}</Paragraph><ComponentTitle symbol={c.symbol}/><Paragraph className="intro">{c.description}</Paragraph><View className="badge-row"><Badge>{c.stability??`Proposed ${c.proposedStability}`}</Badge><Badge>{c.ownerConfirmation==='pending'?'Owner confirmation pending':'API contract'}</Badge></View><Paragraph>Platform verification is tracked separately. <A href="/guides/platform-support/">Check platform support</A></Paragraph><Code>{`import { ${c.symbol} } from ${JSON.stringify(c.importPath)};`}</Code><StoryPanel key={c.id} component={c}/>{c.example.limitations.length?<Section className="notice"><Heading level={3}>Supply application data</Heading>{c.example.limitations.map((p:any)=><Paragraph key={p.prop}>{p.prop}: <Code>{p.type}</Code>. {p.note}</Paragraph>)}</Section>:null}<Paragraph><A href="/guides/installation/">Install in an Expo app</A> · <A href="/guides/theming/">Connect your theme</A> · <A href="/guides/platform-support/">Read platform limits</A></Paragraph><Verification id={c.id}/><Heading level={2}>Platform support</Heading><View className="platform-list">{Object.entries(c.platforms).map(([p,v]:any)=><Paragraph key={p}><Text className="platform-name">{p}</Text><Badge>{v.status}</Badge></Paragraph>)}</View><Paragraph className="muted">Measured desktop results retain their original archive and date. “Not verified” is an evidence limit; it is separate from the proposed stability promise.</Paragraph><Heading level={2}>Accessibility</Heading>{c.accessibility.notes.map((n:string)=><Paragraph key={n}>{n}</Paragraph>)}<Props variants={c.documentation}/><Heading level={2}>Aliases</Heading>{c.aliases.length?c.aliases.map((a:string)=><Code key={a}>{a}</Code>):<Paragraph>No other public import alias is recorded.</Paragraph>}</>}
function Guide({guide:g}:any){return <><Paragraph className="eyeline">Guide</Paragraph><Heading level={1}>{g.title}</Heading><Paragraph className="intro">{g.description}</Paragraph>{g.sections.map((s:any,i:number)=><Section key={i}><Heading level={2}>{s.title}</Heading>{s.paragraphs?.map((p:string)=><Paragraph key={p}>{p}</Paragraph>)}{s.code?<Snippet source={s.code}/>:null}{s.links?.map((l:any)=><Paragraph key={l.href}><A href={l.href}>{l.label}</A></Paragraph>)}</Section>)}</>}
const buttonSource = `import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import { Paragraph } from "@nyc-tron/ui/components/html";

export default function Example() {
  const counter = useMemo(() => createStore(() => 0), []);
  const count = useStore(counter);
  return (
    <>
      <Button title="Try Button"
        onPress={() => counter.setState(n => n + 1)} />
      <Paragraph aria-live="polite">
        Pressed {count} {count === 1 ? "time" : "times"}
      </Paragraph>
      <Button title="Disabled" disabled />
      <Button title="Loading" loading />
    </>
  );
}`;

function Snippet({source}:{source:string}) {
  const [label,setLabel]=useValue("Copy");
  async function copy(){
    try { await navigator.clipboard.writeText(source); setLabel('Copied!') }
    catch { setLabel("Select code to copy") }
    setTimeout(()=>setLabel("Copy"),2200);
  }
  return <View className="snippet">
    <View className="snippet-head"><Text>App.tsx</Text><Button unstyled onPress={copy} aria-live="polite" title={label}/></View>
    <Text selectable className="source">{source.split(/("[^"\n]*"|'[^'\n]*'|\b(?:import|from|export|default|function|return|const|let|true|false)\b|\b[A-Z]\w*\b)/g).map((t,i)=>
      i%2?<Text key={i} className={/^["']/.test(t)?'str':/^[A-Z]/.test(t)?'tag':'kw'}>{t}</Text>:t)}</Text>
  </View>
}

function Playground(){
  const [name,choose]=useValue("Button");
  const index=select((s:any)=>s.index);
  const entry=index?.components.find((c:any)=>c.package==='@nyc-tron/ui'&&c.symbol===name&&c.importPath!==c.package);
  return <Section className="lab">
    <View className="lab-title"><Heading level={2}>Component playground</Heading>
      {entry&&<A href={`/components/${entry.slug}/`}>Open reference →</A>}</View>
    <View className="choices">{["Button","SegmentedControl","SettingSwitch","SearchBar","ProgressBar"].map(n=>
      <Button unstyled key={n} aria-pressed={n===name} className={n===name?'chosen':'option'} onPress={()=>choose(n)} title={n}/>)}</View>
    <View className="workspace">
      <View className="stage"><Text className="live">Live preview</Text><Demo key={name} name={name}/></View>
      <Snippet key={name} source={name==='Button'?buttonSource:samples[name]}/>
    </View>
  </Section>
}

function Home(){
  return <>
    <Section className="hero">
      <Paragraph className="eyeline">React Native &amp; Expo</Paragraph>
      <Heading level={1}>Build with{"\n"}NYC-Tron <Text>UI</Text></Heading>
      <Paragraph className="intro">Explore native components, try them in your browser, and copy the code into your app.</Paragraph>
      <View className="actions"><A className="start" href="/guides/installation/">Get started →</A><A href="/components/">Browse components</A></View>
    </Section>
    <Playground/>
    <Heading level={2}>Guides</Heading>
    <View className="guide-grid">{[['Getting started','getting-started','Choose an installation path for your app.'],['Theming','theming','Use your own colors, spacing and typography.'],['Platform support','platform-support','Check which controls have been tested on each host.']].map(([title,slug,body])=><Section key={slug}><Heading level={3}><A href={`/guides/${slug}/`}>{title} →</A></Heading><Paragraph>{body}</Paragraph></Section>)}</View>
    <Paragraph className="muted">API reference v{sourceVersion} · Installation examples use the v{sourceVersion} release archives.</Paragraph>
  </>
}
function importLabel(component:{package:string; importPath:string; symbol:string}) {
  const name = component.package.replace(/^@nyc-tron\//, '');
  const path = component.importPath.slice(component.package.length + 1).replace(/^components\//, '');
  return name + ' · ' + (!path ? 'root' : path === component.symbol ? 'direct' : path);
}
export default function App(){
useEffect(()=>{
  function shortcut(e:KeyboardEvent){
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();document.querySelector<HTMLInputElement>('input[aria-label="Search components"]')?.focus();
    }
  }
  window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);
},[]);
const route=select((s:any)=>s.route),index=select((s:any)=>s.index),detail=select((s:any)=>s.detail),query=select((s:any)=>s.query),status=select((s:any)=>s.status),error=select((s:any)=>s.error);const main=useRef<any>(null);
useEffect(()=>{const pop=()=>state.setState({route:routePath(),detail:null,status:'loading',error:''});addEventListener('popstate',pop);fetch(base+'/data/index.json').then(r=>r.json()).then(index=>state.setState({index})).catch(()=>state.setState({error:'The documentation index could not load. Reload this page.',status:'error'}));return()=>removeEventListener('popstate',pop)},[]);
useEffect(()=>{const controller=new AbortController();const component=route.match(/^\/components\/([^/]+)\/?$/),guide=route.match(/^\/guides\/([^/]+)\/?$/);if(!component&&!guide){state.setState({status:'ready',detail:null});return()=>controller.abort();}fetch(base+`/data/${component?'components':'guides'}/${(component??guide)![1]}.json`,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(detail=>{state.setState({detail,status:'ready',error:''});document.title=`${detail.symbol??detail.title} | NYC-Tron UI`;main.current?.focus?.();}).catch(e=>{if(e.name!=='AbortError')state.setState({status:'error',error:'This page could not load. Check the address or browse the component index.'})});return()=>controller.abort();},[route]);
const q=query.trim().toLowerCase();const rank=(c:any)=>[(q?c.symbol.toLowerCase()===q?0:c.symbol.toLowerCase().startsWith(q)?1:2:(c.stability??c.proposedStability)==='stable'?0:1),c.package==='@nyc-tron/ui'?0:1,c.importPath===c.package?1:0];const components=(index?.components.filter((c:any)=>(c.symbol+' '+c.importPath).toLowerCase().includes(q))??[]).sort((a:any,b:any)=>{const ar=rank(a),br=rank(b);return ar[0]-br[0]||ar[1]-br[1]||ar[2]-br[2]||a.symbol.localeCompare(b.symbol)||a.importPath.localeCompare(b.importPath)});const componentRoute=route.startsWith('/components/');return <Page className="site"><A className="skip-link" href="#content" onPress={undefined}>Skip to content</A><Header className="header"><A className="wordmark" href="/">NYC-Tron <Text>UI</Text></A><Nav className="top-nav" aria-label="Main navigation"><A href="/guides/getting-started/">Guides</A><A href="/components/">Components</A><Link href={base+"/storybook/"}>Storybook</Link><A href="https://github.com/mikevocalz/NYC-Tron-UI">GitHub</A></Nav><Text className="release">{sourceVersion}</Text></Header><View className="layout"><Aside className="directory"><Paragraph className="directory-label">Documentation</Paragraph><Input accessibilityLabel="Search components" placeholder="Search components…" value={query} onChangeText={query=>state.setState({query})} className="search"/><Nav aria-label="Documentation sections" className={query?"hidden":"guide-nav"}><A href="/testing/">Test coverage</A>{index?.guides.map((g:any)=><A key={g.slug} href={`/guides/${g.slug}/`}>{g.title}</A>)}</Nav><Paragraph className="directory-label">{query?`${components.length} results`:'Components'}</Paragraph><Nav className="component-nav" aria-label="Component directory">{components.length?components.map((c:any)=><A key={c.id} href={`/components/${c.slug}/`} title={c.importPath} data-current={route===`/components/${c.slug}/`}>{c.symbol}<Text className="import-label">{importLabel(c)}</Text></A>):<Paragraph>No components match. Try a shorter name or clear the search.</Paragraph>}</Nav></Aside><Main id="content" data-component-id={componentRoute?detail?.id:undefined} ref={main} tabIndex={-1} className="content">{error?<><Heading level={1}>Page unavailable</Heading><Paragraph role="alert">{error}</Paragraph><A href="/components/">Browse components</A></>:status==='loading'?<Paragraph aria-live="polite">Loading documentation…</Paragraph>:detail?componentRoute?<ComponentPage component={detail}/>:<Guide guide={detail}/>:route==='/testing/'?<Testing index={index} components={components}/>:route==='/components/'?<><Heading level={1}>Components</Heading><Paragraph className="intro">Browse {index?.components.length??0} public component exports. Open a preview to explore the example, source code, {index?.ownerConfirmation==='pending'?'proposed':'confirmed'} stability and measured platforms.</Paragraph><View className="catalog-grid">{components.map((c:any)=><Section key={c.id}><A href={`/components/${c.slug}/`} aria-label={`Preview ${c.symbol} from ${c.importPath}`}><PictureImage alt="" loading="lazy" className="preview-tile" width="560" height="340" src={base+"/previews/"+storyId(c)+".jpg"}/></A><Heading level={2}><A href={`/components/${c.slug}/`}>{c.symbol}</A></Heading><Paragraph className="muted">{c.importPath}</Paragraph><Badge>{c.stability??`Proposed ${c.proposedStability}`}</Badge></Section>)}</View></>:<Home/>}</Main></View><Footer className="footer"><Paragraph>NYC-Tron UI</Paragraph><A href="/guides/versioning/">Versioning policy</A><A href="/guides/changelog/">Changelog</A></Footer><Nav className="mobile-tabs" aria-label="Mobile navigation"><A href="/">Home</A><A href="/guides/getting-started/">Guides</A><A href="/components/">Components</A></Nav></Page>}

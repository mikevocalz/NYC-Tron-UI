import {version as sourceVersion} from "../../packages/ui/package.json";
import {publishedVersion} from "../guides.mjs";
import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { TextInput } from 'react-native';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { Page, Page as View, Text, Header, Main, Footer, Nav, Aside, Article, Section, Heading, Paragraph, Link } from '../../packages/ui/src/components/html/semantic.web';
import { Button } from '../../packages/ui/src/components/Button';
import { Card } from '../../packages/ui/src/components/Card';
import { TextField } from '../../packages/ui/src/components/TextField';
import { NavigationRail, NavigationShell } from '../../packages/ui/src/components/NavigationRail';

const state=createStore<any>(()=>({route:location.pathname,query:'',index:null,detail:null,status:'loading',error:'',presses:0,draft:'',selected:'overview'}));
const select=(f:any)=>useStore(state,f);
function go(href:string,e?:any){if(e?.metaKey||e?.ctrlKey)return;e?.preventDefault?.();history.pushState({},'',href);state.setState({route:href,detail:null,status:'loading',error:''});window.scrollTo(0,0);}
function A({href,children,...rest}:any){return <Link {...rest} href={href} onPress={(e:any)=>href.startsWith('/')?go(href,e):undefined}>{children}</Link>}
function Code({children}:any){return <Text selectable className="code" style={{fontFamily:'monospace',whiteSpace:'pre-wrap'} as any}>{children}</Text>}
function Badge({children}:any){return <Text className="badge">{children}</Text>}
function Demo({name}:any){const presses=select((s:any)=>s.presses),draft=select((s:any)=>s.draft),selected=select((s:any)=>s.selected);const items=[{id:'overview',label:'Overview'},{id:'details',label:'Details'},{id:'disabled',label:'Disabled',disabled:true}];const rail=<NavigationRail edge="left" unstyled items={items} selectedId={selected} onSelectionChange={v=>state.setState({selected:v})} />;return <View className="demo" testID="component-demo">
{name==='Button'?<><Button testID="docs-demo-button" title="Try Button" onPress={()=>state.setState({presses:presses+1})}  /><Paragraph aria-live="polite" data-testid="press-result">Pressed {presses} {presses===1?'time':'times'}</Paragraph><Button title="Disabled" disabled/><Button title="Loading" loading/></>:null}
{name==='Card'?<Card unstyled style={{padding:20,borderWidth:1,borderColor:'#b2c0d2',borderRadius:12}}><Heading level={3}>App-owned content</Heading><Paragraph>Card groups content. Your app owns the theme and the actions.</Paragraph></Card>:null}
{name==='TextField'?<><TextField id="docs-field" label="Project name" value={draft} onChangeText={v=>state.setState({draft:v})} helperText="Your draft stays while this page resizes."/><TextField id="docs-field-error" label="Invalid project" value="" errorText="Enter a project name."/><TextField id="docs-field-disabled" label="Read-only project" value="Library" editable={false}/></>:null}
{name==='NavigationRail'?<>{rail}<Paragraph aria-live="polite">Selected: {selected}</Paragraph></>:null}
{name==='NavigationShell'?<NavigationShell edge="left" rail={rail}><Card unstyled style={{padding:20}}><Heading level={3}>{selected==='overview'?'Overview':'Details'}</Heading><Paragraph>Content is independent of navigation policy. This isolated fixture does not choose an app shell from viewport width.</Paragraph></Card></NavigationShell>:null}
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

function ComponentPage({component:c}:any){const hasDemo=c.package==='@nyc-tron/ui'&&['Button','Card','TextField','NavigationRail','NavigationShell'].includes(c.symbol);return <><Paragraph className="eyeline">{c.category}</Paragraph><ComponentTitle symbol={c.symbol}/><Paragraph className="intro">{c.description}</Paragraph><View className="badge-row"><Badge>{c.stability??`Proposed ${c.proposedStability}`}</Badge><Badge>{c.ownerConfirmation==='pending'?'Owner confirmation pending':'Owner-confirmed stability'}</Badge></View><Code>{`import { ${c.symbol} } from ${JSON.stringify(c.importPath)};`}</Code><Heading level={2}>Example</Heading>{hasDemo?<Demo name={c.symbol}/>:<Paragraph className="notice">This export needs its documented host and application data. Its example is a declaration-derived starting point; platform runtime verification is not recorded here.</Paragraph>}<Code>{c.example.code}</Code>{c.example.limitations.length?<Section className="notice"><Heading level={3}>Supply application data</Heading>{c.example.limitations.map((p:any)=><Paragraph key={p.prop}>{p.prop}: <Code>{p.type}</Code>. {p.note}</Paragraph>)}</Section>:null}<Paragraph><A href="/guides/installation/">Install in an Expo app</A> · <A href="/guides/theming/">Connect your theme</A> · <A href="/guides/platform-support/">Read platform limits</A></Paragraph><Verification id={c.id}/><Heading level={2}>Recorded platform support</Heading><View className="platform-list">{Object.entries(c.platforms).map(([p,v]:any)=><Paragraph key={p}><Text className="platform-name">{p}</Text><Badge>{v.status}</Badge></Paragraph>)}</View><Paragraph className="muted">Measured desktop results retain their original archive and date. “Not verified” is an evidence limit; it is separate from the proposed stability promise.</Paragraph><Heading level={2}>Accessibility</Heading>{c.accessibility.notes.map((n:string)=><Paragraph key={n}>{n}</Paragraph>)}<Props variants={c.documentation}/><Heading level={2}>Aliases</Heading>{c.aliases.length?c.aliases.map((a:string)=><Code key={a}>{a}</Code>):<Paragraph>No other public import alias is recorded.</Paragraph>}</>}
function Guide({guide:g}:any){return <><Paragraph className="eyeline">Guide</Paragraph><Heading level={1}>{g.title}</Heading><Paragraph className="intro">{g.description}</Paragraph>{g.sections.map((s:any,i:number)=><Section key={i}><Heading level={2}>{s.title}</Heading>{s.paragraphs?.map((p:string)=><Paragraph key={p}>{p}</Paragraph>)}{s.code?<Code>{s.code}</Code>:null}{s.links?.map((l:any)=><Paragraph key={l.href}><A href={l.href}>{l.label}</A></Paragraph>)}</Section>)}</>}
function Home(){const confirmation=select((s:any)=>s.index?.ownerConfirmation??'pending');return <><Paragraph className="eyeline">An independent UI library</Paragraph><Heading level={1}>Build with the parts<br/>your app needs.</Heading><Paragraph className="intro">General app components for React Native and Expo. Your app owns the theme. Each import has a documented contract and an honest platform record.</Paragraph><View className="home-links"><A className="primary-link" href="/guides/installation/">Install your first component</A><A href="/components/">Browse components</A></View><Section className="workbench"><Heading level={2}>Start with a real control</Heading><Demo name="Button"/><Code>{'import { Button } from "@nyc-tron/ui/components/Button";\n\n<Button title="Hello" onPress={() => {}} />'}</Code></Section><Heading level={2}>Choose by task</Heading><Paragraph>Find an import, inspect its generated props, try an example and check its platform record before adding it to your app.</Paragraph><View className="guide-grid">{[['Getting started','/guides/getting-started/','Read the library contract and choose an install path.'],['Theming','/guides/theming/','Map your app tokens without adopting a global palette.'],['Platform support','/guides/platform-support/','Separate measured support from unverified behavior.']].map(([title,href,body])=><Section key={href}><Heading level={3}><A href={href}>{title}</A></Heading><Paragraph>{body}</Paragraph></Section>)}</View><Paragraph className="notice">These docs cover v{sourceVersion}. The install guide uses the published v{publishedVersion} archives. {confirmation==='pending'?'Component stability labels are proposals awaiting owner confirmation.':'Component stability follows the confirmed manifest.'} This site is not stable-release approval.</Paragraph></>}
function importLabel(component:{package:string; importPath:string; symbol:string}) {
  const name = component.package.replace(/^@nyc-tron\//, '');
  const path = component.importPath.slice(component.package.length + 1).replace(/^components\//, '');
  return name + ' · ' + (!path ? 'root' : path === component.symbol ? 'direct' : path);
}
function App(){const route=select((s:any)=>s.route),index=select((s:any)=>s.index),detail=select((s:any)=>s.detail),query=select((s:any)=>s.query),status=select((s:any)=>s.status),error=select((s:any)=>s.error);const main=useRef<any>(null);
useEffect(()=>{const pop=()=>state.setState({route:location.pathname,detail:null,status:'loading',error:''});addEventListener('popstate',pop);fetch('/data/index.json').then(r=>r.json()).then(index=>state.setState({index})).catch(()=>state.setState({error:'The documentation index could not load. Reload this page.',status:'error'}));return()=>removeEventListener('popstate',pop)},[]);
useEffect(()=>{const controller=new AbortController();const component=route.match(/^\/components\/([^/]+)\/?$/),guide=route.match(/^\/guides\/([^/]+)\/?$/);if(!component&&!guide){state.setState({status:'ready',detail:null});return()=>controller.abort();}fetch(`/data/${component?'components':'guides'}/${(component??guide)![1]}.json`,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(detail=>{state.setState({detail,status:'ready',error:''});document.title=`${detail.symbol??detail.title} | NYC-Tron UI`;main.current?.focus?.();}).catch(e=>{if(e.name!=='AbortError')state.setState({status:'error',error:'This page could not load. Check the address or browse the component index.'})});return()=>controller.abort();},[route]);
const q=query.trim().toLowerCase();const rank=(c:any)=>[(q?c.symbol.toLowerCase()===q?0:c.symbol.toLowerCase().startsWith(q)?1:2:(c.stability??c.proposedStability)==='stable'?0:1),c.package==='@nyc-tron/ui'?0:1,c.importPath===c.package?1:0];const components=(index?.components.filter((c:any)=>(c.symbol+' '+c.importPath).toLowerCase().includes(q))??[]).sort((a:any,b:any)=>{const ar=rank(a),br=rank(b);return ar[0]-br[0]||ar[1]-br[1]||ar[2]-br[2]||a.symbol.localeCompare(b.symbol)||a.importPath.localeCompare(b.importPath)});const componentRoute=route.startsWith('/components/');return <Page className="site"><A className="skip-link" href="#content" onPress={undefined}>Skip to content</A><Header className="header"><A className="wordmark" href="/">NYC-Tron <Text>UI</Text></A><Nav className="top-nav" aria-label="Main navigation"><A href="/guides/getting-started/">Guides</A><A href="/components/">Components</A><A href="https://github.com/mikevocalz/NYC-Tron-UI">Source</A></Nav><Text className="release">{sourceVersion}</Text></Header><View className="layout"><Aside className="directory"><Paragraph className="directory-label">Find a component</Paragraph><TextInput accessibilityLabel="Search components" placeholder="Name or import path" value={query} onChangeText={query=>state.setState({query})} className="search"/><Nav aria-label="Documentation sections" className="guide-nav"><A href="/testing/">Test coverage</A>{index?.guides.map((g:any)=><A key={g.slug} href={`/guides/${g.slug}/`}>{g.title}</A>)}</Nav><Paragraph className="directory-label">{query?`${components.length} results`:'Components'}</Paragraph><Nav className="component-nav" aria-label="Component directory">{components.length?components.map((c:any)=><A key={c.id} href={`/components/${c.slug}/`} aria-label={`${c.symbol}, ${c.importPath}`} title={c.importPath} data-current={route===`/components/${c.slug}/`}>{c.symbol}<Text className="import-label">{importLabel(c)}</Text></A>):<Paragraph>No components match. Try a shorter name or clear the search.</Paragraph>}</Nav></Aside><Main id="content" data-component-id={componentRoute?detail?.id:undefined} ref={main} tabIndex={-1} className="content">{error?<><Heading level={1}>Page unavailable</Heading><Paragraph role="alert">{error}</Paragraph><A href="/components/">Browse components</A></>:status==='loading'?<Paragraph aria-live="polite">Loading documentation…</Paragraph>:detail?componentRoute?<ComponentPage component={detail}/>:<Guide guide={detail}/>:/^\/testing\/?$/.test(route)?<Testing index={index} components={components}/>:route==='/components/'?<><Heading level={1}>Components</Heading><Paragraph className="intro">Browse {index?.components.length} public component exports. <A href="/testing/">View test coverage</A>. Aliases stay visible; each page records its {index?.ownerConfirmation==='pending'?'proposed':'confirmed'} stability and measured platforms.</Paragraph><View className="catalog-grid">{components.map((c:any)=><Section key={c.id}><Heading level={2}><A href={`/components/${c.slug}/`}>{c.symbol}</A></Heading><Paragraph className="muted">{c.importPath}</Paragraph><Badge>{c.stability??`Proposed ${c.proposedStability}`}</Badge></Section>)}</View></>:<Home/>}</Main></View><Footer className="footer"><Paragraph>App-owned themes. Independent imports. Evidence-based support.</Paragraph><A href="/guides/versioning/">Versioning policy</A><A href="/guides/changelog/">Changelog</A></Footer><Nav className="mobile-tabs" aria-label="Mobile navigation"><A href="/">Home</A><A href="/guides/getting-started/">Guides</A><A href="/components/">Components</A></Nav></Page>}
createRoot(document.getElementById('root')!).render(<App/>);

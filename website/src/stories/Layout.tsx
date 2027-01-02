import React, { useContext, useId } from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Button } from '../../../packages/ui/src/components/Button';
import { useLocalStore } from '../../../packages/ui/src/components/useLocalStore';
import * as H from '../../../packages/ui/src/components/html/semantic.web';
import { PanResponderDrag } from '../../../packages/ui/src/components/gestures/PanResponderDrag';
import { GestureHandlerDrag } from '../../../packages/ui/src/components/gestures/GestureHandlerDrag';
import { CanvasGestureRelations } from '../../../packages/ui/src/components/gestures/canvas-gesture-relations';
import { EditorInteractionScope } from '../../../packages/ui/src/components/gestures/editor-interaction-scope';
import { AdaptiveColumn, AdaptiveColumns } from '../../../packages/ui/src/components/layout/AdaptiveColumns';
import { Collapsible } from '../../../packages/ui/src/components/layout/Collapsible';
import { ContentFrame } from '../../../packages/ui/src/components/layout/ContentFrame';
import { Divider } from '../../../packages/ui/src/components/layout/Divider';
import { SceneFrame } from '../../../packages/ui/src/components/layout/SceneFrame';
import { CollapsibleDrawer } from '../../../packages/ui/src/components/navigation/CollapsibleDrawer';
import { AlertDialog } from '../../../packages/ui/src/components/overlays/AlertDialog.web';
import { AnchoredPopover } from '../../../packages/ui/src/components/overlays/AnchoredPopover';
import { CommandPalette } from '../../../packages/ui/src/components/overlays/CommandPalette';
import { CommandPopover } from '../../../packages/ui/src/components/overlays/CommandPopover';
import { Dialog } from '../../../packages/ui/src/components/overlays/Dialog.web';
import { Lightbox } from '../../../packages/ui/src/components/overlays/Lightbox.web';
import { Portal, PortalHost, PortalProvider } from '../../../packages/ui/src/components/overlays/Portal';
import { Sheet } from '../../../packages/ui/src/components/overlays/Sheet';
import { NightScope } from '../../../packages/ui/src/components/theme/NightScope';
import { TronThemeProvider, useTronTheme } from '../../../packages/ui/src/components/theme/TronThemeProvider.web';
import { ForgeIcon, ForgeIconButton, TronIcon, TronIconButton } from '../../../packages/icons/src/TronIcon.js';
import { NativeNavigationRail } from '../../../packages/native-navigation/src/NativeNavigationRail.web';
import { AdaptivePaneHost } from '../../../packages/panes/src/components/AdaptivePaneHost';
import { SafeAreaFoldableLayout } from '../../../packages/panes/src/components/SafeAreaFoldableLayout';
import { AdaptiveSplitView } from '../../../packages/panes/src/components/AdaptiveSplitView';
import { ReservedRegionsOverride, useReservedRegionsOverride } from '../../../packages/reserved-regions/src/ReservedRegionsOverride';
import { SpatialEntry } from '../../../packages/spatial/src/SpatialEntry';

const ink = 'var(--color-text)';
const accent = 'var(--color-primary)';
const box = {
  padding: 16, gap: 10, borderWidth: 1, borderColor: 'var(--color-border)',
  borderRadius: 12, backgroundColor: 'var(--color-surface-raised)',
};
const row = {flexDirection:'row', gap:12, alignItems:'center', flexWrap:'wrap'} as const;
const directions = ['navigation/arrow-left','navigation/arrow-up','navigation/arrow-down','navigation/arrow-right'];
const destinations = ['Inbox','Scheduled','Sent'].map(label=>({label,id:label}));
const commands = ['Duplicate','Rename','Archive'].map(label=>({label,id:label}));

function ArticlePreview(){
  return <H.Page style={{...box, maxWidth:400}}>
    <H.Header><H.Nav style={row}>
      <H.Link href="https://www.nyc.gov/" target="_blank" style={{color:accent}}>NYC</H.Link>
      <H.Text>City guide</H.Text>
    </H.Nav></H.Header>
    <H.Main><H.Section><H.Article>
      <H.Heading level={2} style={{fontSize:24,fontWeight:'700'}}>Brooklyn Bridge Park</H.Heading>
      <H.Paragraph>Follow the East River from Pier 1 to the carousel.</H.Paragraph>
    </H.Article></H.Section></H.Main>
    <H.Aside style={{padding:10,backgroundColor:'var(--color-surface-sunken)'}}>
      <H.Text>Nearest subway · High Street</H.Text>
    </H.Aside>
    <H.Footer><H.Text style={{fontSize:12}}>Walking route · 12 min</H.Text></H.Footer>
  </H.Page>;
}

function FormPreview(){
  const id = useId();
  const [title,draft]=useLocalStore(()=>'My album');
  const [saved,result]=useLocalStore(()=>'');
  const name = title.trim();
  return <H.Form onSubmit={()=>{if(name) result.set(name)}} style={{...box,width:360,maxWidth:'100%',padding:20,gap:16}}>
    <H.Fieldset style={{display:'flex',flexDirection:'column',gap:6}}>
      <H.Legend style={{fontSize:20,fontWeight:'700',marginBottom:14}}>Collection</H.Legend>
      <H.Label htmlFor={id} style={{fontSize:14,fontWeight:'600'}}>Name</H.Label>
      <H.Input id={id} value={title} onChangeText={value=>{draft.set(value);result.set('')}}
        style={{width:'100%',minWidth:0,minHeight:44,paddingHorizontal:12,fontSize:16,color:ink,
          borderRadius:8,borderWidth:1,borderColor:'var(--color-border)',backgroundColor:'var(--color-surface-sunken)'}}/>
    </H.Fieldset>
    <H.FormSubmitButton title="Save" disabled={!name}
      style={{minHeight:44,padding:10,borderRadius:8,backgroundColor:accent,color:'var(--color-on-primary)',opacity:name?1:0.5}}/>
    {saved&&<Text accessibilityLiveRegion="polite" style={{color:ink}}>Saved “{saved}”</Text>}
  </H.Form>;
}

function TablePreview(){
  const cell={paddingHorizontal:6,paddingVertical:10,textAlign:'left'} as const;
  return <H.Table style={{...box,width:340,maxWidth:'100%'}}>
    <H.TableCaption style={{...cell,fontWeight:'bold'}}>Departures</H.TableCaption>
    <H.TableHead><H.TableRow>
      {['Train','Destination','Time'].map(key=><H.TableHeaderCell scope="col" key={key} style={cell}>{key}</H.TableHeaderCell>)}
    </H.TableRow></H.TableHead>
    <H.TableBody>{[['A','Inwood','8:32'],['C','Euclid','8:41']].map(line=>
      <H.TableRow key={line[0]}>{line.map(value=><H.TableCell key={value} style={cell}>{value}</H.TableCell>)}</H.TableRow>)}
    </H.TableBody>
  </H.Table>;
}

function Pointer({Transport=PanResponderDrag}){
  const [point,position]=useLocalStore(()=>({x:0,y:0}));
  return <Transport onBegin={position.set} onMove={position.set} onRelease={position.set} onCancel={()=>position.set({x:0,y:0})}>
    <View style={{...box,padding:32,alignItems:'center',touchAction:'none'}}>
      <Text selectable={false} style={{color:accent}}>Drag across this pad</Text>
      <Text selectable={false}>X {Math.round(point.x)} · Y {Math.round(point.y)}</Text>
    </View>
  </Transport>;
}

function ReadScope(){
  const scope=useContext(EditorInteractionScope);
  const mode=useContext(CanvasGestureRelations);
  return <View style={box}><Text>{scope} · {mode.onePointerPan?'One pointer':'Two pointers'}</Text></View>;
}
function Scopes(){
  const [single,mode]=useLocalStore(()=>true);
  return <EditorInteractionScope.Provider value={single?'Sketch':'Map'}>
    <CanvasGestureRelations.Provider value={{gestures:[],onePointerPan:single}}>
      <ReadScope/><Button title="Switch canvas" onPress={()=>mode.set(!single)}/>
    </CanvasGestureRelations.Provider>
  </EditorInteractionScope.Provider>;
}

function Columns(){
  return <AdaptiveColumns gap={12} style={{width:450,maxWidth:'100%'}}>
    {['Brooklyn','Queens','Manhattan'].map((name,i)=><AdaptiveColumn key={name} minWidth={112} style={box}>
      <Text>{name}</Text><Text style={{fontSize:22,color:accent}}>{[12,7,18][i]} stops</Text>
    </AdaptiveColumn>)}
  </AdaptiveColumns>;
}

function NavSample({drawer=false}){
  const [selected,route]=useLocalStore(()=>'Inbox');
  const [open,pane]=useLocalStore(()=>true);
  const options={items:destinations,selectedId:selected,onSelectionChange:route.set};
  const detail=<View style={box}><Text>{selected}</Text></View>;
  if(drawer) return <View style={{width:'100%',minHeight:230}}>
    <CollapsibleDrawer mode="compact" open={open} onOpenChange={pane.set} expandedWidth={185}
      title="Mail" {...options}>{detail}</CollapsibleDrawer>
  </View>;
  return <View style={row}>
    <NativeNavigationRail expanded width={144} height={200} {...options} indicatorColor="var(--color-surface-sunken)" foregroundColor={ink} activeColor={accent}/>
    {detail}
  </View>;
}

function Portals(){
  const [visible,show]=useLocalStore(()=>true);
  return <PortalProvider>
    <Button title={visible?'Hide message':'Show message'} onPress={()=>show.set(!visible)}/>
    {visible&&<Portal><Text style={{color:accent}}>Draft saved</Text></Portal>}
    <PortalHost fill={false} style={box}/>
  </PortalProvider>;
}

const images = ['Day','Night'].map((alt,i)=>({
  width:320,height:180,alt:alt+' skyline',
  src:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${i?'midnightblue':'skyblue'}"/><circle fill="${i?'ivory':'gold'}" cx="245" cy="54" r="26"/><path fill="slateblue" d="M0 180V95h45v25h20V65h34V46h20v64h31V80h25v40h61v-10h35V70h49v110Z"/></svg>`)
}));

function Overlay({kind}:{kind:string}){
  const [open,change]=useLocalStore(()=>false);
  const [selected,pick]=useLocalStore(()=>'');
  const {width,height}=useWindowDimensions();
  const geometry={anchor:{x:Math.max(0,(width-300)/2),y:10,width:1,height:1},usableRegions:[{x:0,y:0,width,height}]};
  const toggle={open,onOpenChange:change.set};
  const close=()=>change.set(false);
  const select=(id:string)=>{pick.set(id);close()};
  if(kind==='AnchoredPopover')return <AnchoredPopover {...toggle} accessibilityLabel="Route details"
    trigger={({toggle,triggerProps})=><Button {...triggerProps} title="Route details" onPress={toggle}/>}>
    <Text>3 stops · 14 min</Text><Button title="Done" onPress={close}/>
  </AnchoredPopover>;
  return <View style={{gap:10}}>
    <Button title={'Open '+kind} onPress={()=>change.set(true)}/>
    {selected&&<Text accessibilityLiveRegion="polite">{selected}</Text>}
    {kind==='AlertDialog'&&<AlertDialog {...toggle} title="Archive draft?" confirmLabel="Archive" onConfirm={()=>select('Archived')}/>}
    {kind==='Dialog'&&<Dialog {...toggle} title="About this route" showCloseButton closeButtonLabel="Close">
      <Text>Starts at Brooklyn Bridge Park and ends at Dumbo.</Text>
    </Dialog>}
    {kind==='CommandPopover'&&<CommandPopover {...geometry} visible={open} onDismiss={close} onSelect={select} items={commands}/>}
    {kind==='CommandPalette'&&<CommandPalette {...geometry} {...toggle} onSelect={select} commands={commands}/>}
    {kind==='Sheet'&&<Sheet {...toggle} title="Departures" closeLabel="Close"><TablePreview/></Sheet>}
    {kind==='Lightbox'&&<Lightbox open={open} onClose={close} title="Skyline" images={images}/>}
  </View>;
}

function ThemeCard(){
  const theme=useTronTheme();
  return <View style={[box,theme?.variables as any]}>
    <Text style={{color:ink}}>{theme?.colorScheme??'Night'} · NYC-Tron</Text>
    <Button title="Continue" onPress={()=>{}} disabled/>
  </View>;
}

function IconActions({Icon=TronIconButton}){
  const [page,num]=useLocalStore(()=>2);
  return <View style={row}>
    <Icon reducedMotion name="navigation/arrow-left" label="Previous" color={accent} disabled={page===1} onPress={()=>num.set(page-1)}/>
    <Text>{page} / 5</Text>
    <Icon reducedMotion name="navigation/arrow-right" label="Next" color={accent} disabled={page===5} onPress={()=>num.set(page+1)}/>
  </View>;
}

function Panes({safe=false}){
  const [rect,measure]=useLocalStore(()=>({x:0,y:0,width:0,height:0}));
  const regions=useReservedRegionsOverride();
  const props={
    master:<View style={{...box,flex:1}}><Text>Inbox</Text><Text>Sent</Text></View>,
    detail:<View style={{...box,flex:1}}><Text style={{color:accent}}>New conversation</Text><Text>Draft saved</Text></View>,
    masterConfig:{present:true,minWidth:90,preferredWidth:124}, detailConfig:{minWidth:125},
    container:rect,regions:regions??[],style:{flex:1},
  };
  return <View style={{width:'100%',height:180}} onLayout={e=>measure.set(e.nativeEvent.layout)}>
    {rect.width>36&&rect.height>36&&(safe
      ?<SafeAreaFoldableLayout {...props} safeAreaInsets={{top:12,left:12,bottom:12,right:12}}/>
      :<AdaptivePaneHost {...props}/>)}
  </View>;
}

// SplitView renders Expo Router's Slot and needs a router layout, which this
// static Storybook build does not have. Its preview shows the same columns
// through AdaptiveSplitView, the shared route-independent host, and says so.
function SplitColumns({routed=false}){
  return <View style={{width:'100%',gap:8}}>
    {routed?<Text>SplitView needs an Expo Router layout; this preview renders the same columns with AdaptiveSplitView.</Text>:null}
    <View style={{width:'100%',height:180}}>
      <AdaptiveSplitView>
        <AdaptiveSplitView.Column minWidth={90} preferredWidth={124}>
          <View style={{...box,flex:1}}><Text>Projects</Text><Text>Archive</Text></View>
        </AdaptiveSplitView.Column>
        <AdaptiveSplitView.Content minWidth={125}>
          <View style={{...box,flex:1}}><Text style={{color:accent}}>Project details</Text><Text>Updated today</Text></View>
        </AdaptiveSplitView.Content>
      </AdaptiveSplitView>
    </View>
  </View>;
}

function repeated(names:string,Example:React.ComponentType){
  return Object.fromEntries(names.split(' ').map(name=>[name,Example]));
}

export const layout: Record<string,React.ComponentType<any>> = {
  ...repeated('Article Aside Footer Header Heading Link Main Nav Page Paragraph Section Text',ArticlePreview),
  ...repeated('Fieldset Form FormSubmitButton Input html/Label Legend',FormPreview),
  ...repeated('Table TableBody TableCaption TableCell TableHead TableHeaderCell TableRow',TablePreview),
  ...repeated('Portal PortalProvider PortalHost',Portals),
  ...Object.fromEntries(['AlertDialog','AnchoredPopover','CommandPalette','CommandPopover','Dialog','Lightbox','Sheet']
    .map(kind=>[kind,()=> <Overlay kind={kind}/>])),
  PanResponderDrag:Pointer,
  GestureHandlerDrag:()=> <GestureHandlerRootView><Pointer Transport={GestureHandlerDrag}/></GestureHandlerRootView>,
  CanvasGestureRelations:Scopes, EditorInteractionScope:Scopes,
  AdaptiveColumns:Columns,AdaptiveColumn:Columns,
  Collapsible:()=>{
    const [open,toggle]=useLocalStore(()=>true);
    return <Collapsible label="Trip details" open={open} onOpenChange={toggle.set}><TablePreview/></Collapsible>;
  },
  ContentFrame:()=> <ContentFrame maxWidth={320}><ArticlePreview/></ContentFrame>,
  Divider:()=> <View style={box}><Text>Recent</Text><Divider/><Text>Archived</Text></View>,
  SceneFrame:()=> <SceneFrame aspectRatio={16/9} style={{width:350,maxWidth:'100%',backgroundColor:'var(--color-surface-sunken)',alignItems:'center',justifyContent:'center'}}>
    <Text>16 ∶ 9</Text>
  </SceneFrame>,
  CollapsibleDrawer:()=> <NavSample drawer/>,
  NativeNavigationRail:NavSample,
  AdaptivePaneHost:Panes,
  SafeAreaFoldableLayout:()=> <Panes safe/>,
  AdaptiveSplitView:()=> <SplitColumns/>,
  SplitView:()=> <SplitColumns routed/>,
  ReservedRegionsOverride:()=> <ReservedRegionsOverride regions={[]}><Panes/></ReservedRegionsOverride>,
  SpatialEntry:()=> <SpatialEntry providers={[]} request={{mode:'immersive-vr'}}
    labels={{enter:'View in VR',exit:'Exit VR',unavailable:'Inline preview · No headset provider attached'}}>
    <ArticlePreview/>
  </SpatialEntry>,
  ForgeIcon:()=> <View style={row}>{directions.map(name=><ForgeIcon reducedMotion key={name} name={name} size={32} color={accent}/>)}</View>,
  TronIcon:()=> <View style={row}>{directions.map(name=><TronIcon reducedMotion key={name} name={name} size={32} color={accent}/>)}</View>,
  TronIconButton:IconActions,
  ForgeIconButton:()=> <IconActions Icon={ForgeIconButton}/>,
  NightScope:()=> <NightScope><ThemeCard/></NightScope>,
  TronThemeProvider:()=> <View style={row}>{(['light','dark'] as const).map(colorScheme=>
    <TronThemeProvider key={colorScheme} colorScheme={colorScheme}><ThemeCard/></TronThemeProvider>)}</View>,
};

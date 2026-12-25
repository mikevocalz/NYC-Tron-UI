import { Text, View } from 'react-native';
import { Button } from '../../../packages/ui/src/components/Button';
import { Image } from '../../../packages/ui/src/components/content/Image';
import { useLocalStore } from '../../../packages/ui/src/components/useLocalStore';
import { findLiteralText, replaceLiteralText } from '../../../packages/ui/src/components/shell/find-replace-model';
import { NativeChart } from '../../../packages/native-charts/src/NativeChart.web';
import { ArcKnob } from '../../../packages/native-controls/src/ArcKnob.web';
import { XYPad } from '../../../packages/native-controls/src/XYPad.web';
import { DisplayP3DiscLayer } from '../../../packages/native-controls/src/DisplayP3DiscLayer.web';
import { NativePointerInput } from '../../../packages/native-controls/src/NativePointerInput.web';
import { NativeVideoPlayer } from '../../../packages/native-controls/src/NativeVideoPlayer.web';
import { CalendarDatePicker, CalendarTimePicker } from '../../../packages/expo-controls/src/components/CalendarDatePicker.web';
import { CalendarDateRangePicker, type DateRangeValue } from '../../../packages/expo-controls/src/components/CalendarDateRangePicker.web';
import { ContextMenu } from '../../../packages/expo-controls/src/components/ContextMenu.web';
import { FindReplacePopover } from '../../../packages/expo-controls/src/components/FindReplacePopover.web';
import { NativeActionMenu } from '../../../packages/expo-controls/src/components/NativeActionMenu.web';
import { NativeDropdown } from '../../../packages/expo-controls/src/components/NativeDropdown';
import { NativePopover } from '../../../packages/expo-controls/src/components/NativePopover.web';
import { NativeSliderField } from '../../../packages/expo-controls/src/components/NativeSliderField.web';
import { NativeSplitButton } from '../../../packages/expo-controls/src/components/NativeSplitButton.web';
import { Select } from '../../../packages/expo-controls/src/components/Select.web';
import { Tooltip } from '../../../packages/expo-controls/src/components/Tooltip.web';

export const nativeLive = [
  '@nyc-tron/native-charts/NativeChart',
  ...['ArcKnob','XYPad','DisplayP3DiscLayer','NativePointerInput','NativeVideoPlayer']
    .map(name => '@nyc-tron/native-controls/' + name),
  ...['CalendarDatePicker','CalendarTimePicker','CalendarDateRangePicker','ContextMenu',
    'FindReplacePopover','NativeActionMenu','NativeDropdown','NativePopover','NativeSliderField',
    'NativeSplitButton','Select','Tooltip'].map(name => '@nyc-tron/expo-controls/' + name),
];

// Unmodified screenshots from the two desktop test hosts. The inspector
// wrappers mount their platform's Popover. Name the observed state explicitly.
const workspace = ['workspace-light', 1024, 681] as const;
const inspector = ['09-native-inspector', 1024, 768] as const;
const captures: Record<string, [string, number, number, string]> = {
  AnchoredInspector: [...workspace, 'Inspect document opens the inspector. This capture shows its button with the inspector closed.'],
  Popover: [...workspace, 'The Inspect document button anchors the AppKit popover, shown closed.'],
  Button: [...workspace, 'Save local changes sits below the collection picker.'],
  DragDropView: ['document-window',680,620,'The outlined area accepts the saved document from another window.'],
  SegmentedControl: ['preferences-dark',1024,681,'Dark is selected in the three-way appearance control.'],
  Select: [...workspace, 'The Collection picker shows Studio.'],
  Sidebar: [...workspace, 'The sidebar lists Document, Preferences and a protected destination.'],
  SidebarItem: [...workspace, 'Document is the selected sidebar item.'],
  SplitView: [...workspace, 'A vertical divider separates the sidebar from the document.'],
  TextField: [...workspace, 'The focused title field contains “Edited inside the actual NSPopover”.'],
  Tooltip: ['native-tooltip-visible',213,18,'The Save button displays its checkpoint hint.'],
  TronNavigationView: ['navigation-high-contrast',992,688,'The navigation pane shows Workspace selected in high contrast.'],
  WindowsNavigationHost: ['03-accepted',1040,736,'The app accepted navigation to Workspace.'],
  WindowsDragSource: ['10-native-drag-rejected',552,720,'The shared draft stays in the main window after a rejected drop.'],
  WindowsDropTarget: ['04-native-document',600,520,'The document window shows the drop target above the transfer count.'],
  WindowsContextMenu: ['08-native-tooltip',1024,768,'Native context anchor appears below the command menu. Its context menu is closed.'],
  WindowsInspector: [...inspector,'The open inspector contains a note field and three actions.'],
  WindowsMenuButton: ['07-native-menu',1024,768,'The command menu shows one available command and one disabled command.'],
  WindowsPopover: [...inspector,'WindowsInspector uses the WindowsPopover surface to edit a document note.'],
  WindowsTooltip: ['08-native-tooltip',1024,768,'The tooltip displays “Native tooltip details” above its anchor.'],
};

function Desktop({pkg,name}: {pkg:string,name:string}) {
  const [file,width,height,caption] = captures[name];
  const mac = pkg === '@nyc-tron/macos-appkit';
  const url = 'https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49773570380/artifacts/' +
    (mac ? '16988846786' : '16988605284');
  return <View style={{gap:12, width, maxWidth:'100%'}}>
    <Text>{mac ? 'macOS AppKit' : 'Windows WinUI 3'} · Static capture</Text>
    <Image source={'./captures/' + file + '.png'} alt={name + ' in the desktop test app'}
      aspectRatio={width/height} fit="contain" rounded={false} />
    <Text>{caption}</Text>
    <Text role="link" {...{href:url}} style={{textDecorationLine:'underline'}}>Download original test captures</Text>
  </View>;
}

function Instruments({name}:{name:string}) {
  const [level, volume] = useLocalStore(() => 65);
  const [point, position] = useLocalStore(() => ({x:0.35,y:0.7}));
  const [event, report] = useLocalStore(() => name==='NativeVideoPlayer' ? 'Loading video' : 'Move a pointer here or focus the surface and press a key.');
  const [paused, playback] = useLocalStore(() => true);
  switch(name) {
    case 'NativeChart': return <NativeChart kind="area" xAxisLabel="Day" yAxisLabel="Trips"
      colors={{series:['var(--color-primary)'],grid:'var(--color-border)',axis:'var(--color-text-muted)',label:'var(--color-text)'}}
      series={[{id:'rides',label:'Daily trips',points:[14,22,19,31,28,41,37].map((y,i)=>({x:i+1,y}))}]} />;
    case 'ArcKnob': return <ArcKnob label="Volume" minimum={0} maximum={100} step={1} value={level} onCommit={volume.set}/>;
    case 'XYPad': return <XYPad label="Position" {...point} size={180} onCommit={position.set}/>;
    case 'DisplayP3DiscLayer': return <DisplayP3DiscLayer size={192} value={1}/>;
    case 'NativePointerInput': return <>
      <View style={{alignSelf:'flex-start',borderWidth:1,borderColor:'var(--color-border)',backgroundColor:'var(--color-surface-sunken)'}}>
        <NativePointerInput label="Pointer coordinates" width={200} height={144}
          onKey={e=>report.set(e.phase + ' · ' + e.key)}
          onBatch={({phase,samples})=>{
            const sample=samples.at(-1);
            if (sample) report.set([sample.kind,phase,Math.round(sample.x),Math.round(sample.y)].join(' · '));
          }}/>
      </View><Text>{event}</Text>
    </>;
    case 'NativeVideoPlayer': return <>
      <NativeVideoPlayer sourceId="test-pattern" uri={new URL('./captures/decoder.webm', document.baseURI).href}
        label="Video test pattern" width={208} height={117} paused={paused} muted
        onStatus={({status,error})=>{
          if(status==='ended'||status==='error') playback.set(true);
          report.set(error || status);
        }}/>
      <Button onPress={()=>playback.set(!paused)} title={paused?'Play':'Pause'} />
      <Text>{event}</Text>
    </>;
  }
}

const options = ['Brooklyn','Queens','Manhattan'].map(value=>({label:value,value}));
const actions = [{id:'duplicate',title:'Duplicate'},{id:'archive',title:'Archive'}];

function Expo({name}:{name:string}) {
  const [date,day] = useLocalStore(()=>'2026-09-14');
  const [time,clock] = useLocalStore(()=>'09:30');
  const [range,dates] = useLocalStore<DateRangeValue>(()=>({start:'2026-09-14',end:'2026-09-18'}));
  const [value,picker] = useLocalStore(()=>'Brooklyn');
  const [level,gain] = useLocalStore(()=>60);
  const [open,panel] = useLocalStore(()=>false);
  const [status,announce] = useLocalStore(()=>'');
  const [text,draft] = useLocalStore(()=>'Visit Brooklyn Bridge and Brooklyn Heights.');
  const doc = {id:'route',revision:text,text};
  const menu = {actions,onAction:(id:string)=>announce.set(id==='archive'?'Archived':'Duplicated')};
  const feedback = <Text accessibilityLiveRegion="polite">{status}</Text>;
  switch(name) {
    case 'CalendarDatePicker': return <CalendarDatePicker label="Departure" value={date} onChange={day.set}/>;
    case 'CalendarTimePicker': return <CalendarTimePicker label="Departure" value={time} onChange={clock.set}/>;
    case 'CalendarDateRangePicker': return <CalendarDateRangePicker label="Trip dates" value={range} onChange={dates.set}/>;
    case 'ContextMenu': return <><ContextMenu accessibilityLabel="Trip options" {...menu}>
      <Text>Right-click for trip options</Text></ContextMenu>{feedback}</>;
    case 'FindReplacePopover': return <>
      <Text>{text}</Text>
      <FindReplacePopover document={doc} open={open} onOpenChange={panel.set} initialQuery="Brooklyn"
        trigger={({toggle,triggerProps})=><Button {...triggerProps} onPress={toggle} title="Find and replace" />}
        onFind={query=>findLiteralText(text,query)}
        onReplace={request=>{draft.set(replaceLiteralText(doc,request));announce.set('Updated');}}
        onNavigate={(_,match)=>announce.set('Match at character '+(match.start+1))}/>
      {feedback}
    </>;
    case 'NativeActionMenu': return <><NativeActionMenu accessibilityLabel="Trip options"
      trigger={<Text>Trip options ▾</Text>} {...menu}/>{feedback}</>;
    case 'NativeDropdown': return <>
      <NativeDropdown label="Destination" options={options} value={value} onValueChange={picker.set}/>
    </>;
    case 'NativePopover': return <NativePopover accessibilityLabel="Route details" open={open} onOpenChange={panel.set}
      trigger={({toggle,triggerProps})=><Button {...triggerProps} onPress={toggle} title="Route details" />}>
      <Text>Brooklyn Bridge to City Hall · 25 minutes on foot</Text>
    </NativePopover>;
    case 'NativeSliderField': return <NativeSliderField label="Volume" value={level} min={0} max={100} step={1} unit="%" onCommit={gain.set}/>;
    case 'NativeSplitButton': return <><NativeSplitButton label="Save trip" onPress={()=>announce.set('Saved')} {...menu}/>{feedback}</>;
    case 'Select': return <Select label="Destination" options={options} value={value} onValueChange={picker.set}/>;
    case 'Tooltip': return <><Tooltip label="Save this trip for later">
      <Button onPress={()=>announce.set('Saved')} title="Save" /></Tooltip>{feedback}</>;
  }
}

export function Native({pkg,name}:{pkg:string,name:string}) {
  if(pkg==='@nyc-tron/macos-appkit'||pkg==='@nyc-tron/windows-fluent-fabric') return <Desktop pkg={pkg} name={name}/>;
  return <View style={{gap:16,width:380,maxWidth:'100%'}}>
    <Text>Web adapter</Text>
    {pkg==='@nyc-tron/expo-controls'?<Expo key={name} name={name}/>:<Instruments key={name} name={name}/>}
  </View>;
}

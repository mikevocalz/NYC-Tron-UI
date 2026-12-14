import './global.css';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { tronLightTheme } from '@nyc-tron/core/presets/tron';
import { NativeActionMenu } from '@nyc-tron/expo-controls/NativeActionMenu';
import { NativeDropdown } from '@nyc-tron/expo-controls/NativeDropdown';
import { NativeNavigationRail } from '@nyc-tron/native-navigation/NativeNavigationRail';
import { ArcKnob } from '@nyc-tron/native-controls/ArcKnob';
import { XYPad } from '@nyc-tron/native-controls/XYPad';
import { NativeChart } from '@nyc-tron/native-charts/NativeChart';
import { chartColorsFromTheme } from '@nyc-tron/native-charts/types';
import { Button } from '@nyc-tron/ui/components/Button';
import { useLocalStore } from '@nyc-tron/ui/components/useLocalStore';

type Section = 'controls' | 'navigation' | 'instruments' | 'charts';
const sections: readonly Section[] = ['controls', 'navigation', 'instruments', 'charts'];
const palette = tronLightTheme.colors;
const chartColors = chartColorsFromTheme(palette);
const series = [{ id: 'archive', label: 'Archive timing', points: [{ x: 1, y: 2 }, { x: 2, y: 5 }, { x: 3, y: 4 }] }];

function Caption({ children, testID }: { children: string; testID?: string }) {
  return <Text testID={testID} {...{className:'text-text'}}>{children}</Text>;
}

function Controls() {
  const [state, store] = useLocalStore(() => ({ quality: 'draft', action: '' }));
  return <>
    <NativeDropdown label="Archive quality" value={state.quality} testID="adapter-quality"
      options={[{ value: 'draft', label: 'Draft archive' }, { value: 'full', label: 'Full archive' }]}
      onValueChange={quality => store.set(previous => ({ ...previous, quality }))} />
    <Caption testID="adapter-quality-result">{'Quality: ' + state.quality}</Caption>
    <NativeActionMenu accessibilityLabel="Archive actions" testID="adapter-menu"
      trigger={<Caption>Archive actions</Caption>}
      actions={[{ id: 'flag', title: 'Flag archive' }, { id: 'erase', title: 'Erase archive', disabled: true }]}
      onAction={action => store.set(previous => ({ ...previous, action }))} />
    <Caption testID="adapter-menu-result">{'Menu action: ' + (state.action || 'none')}</Caption>
  </>;
}

function Navigation() {
  const [selected, store] = useLocalStore(() => 'library');
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
    <Caption testID="adapter-navigation-result">{'Destination: ' + selected}</Caption>
    <NativeNavigationRail width={108} height={176}
      items={[{ id: 'library', label: 'Archive library', glyph: 'A' }, { id: 'reports', label: 'Archive reports', glyph: 'R' }]}
      activeColor={palette.primary} foregroundColor={palette.text} backgroundColor={palette.surfaceRaised}
      selectedId={selected} onSelectionChange={value => store.set(value)} />
  </View>;
}

function Instruments() {
  const initialPoint = { x: 0.05, y: 0.05 };
  const [state, store] = useLocalStore(() => ({ gain: 0.25, ...initialPoint }));
  const filterChanged = Math.hypot(state.x - initialPoint.x, state.y - initialPoint.y) > 0.01;
  return <>
    <ArcKnob label="Archive gain" minimum={0} maximum={1} value={state.gain} size={108} step={0.01}
      onCommit={gain => store.set(previous => ({ ...previous, gain }))} accentColor={palette.primary} textColor={palette.text} />
    <XYPad label="Archive filter" x={state.x} y={state.y} size={160}
      onCommit={({ x, y }) => store.set(previous => ({ ...previous, x, y }))}
      accentColor={palette.primary} backgroundColor={palette.surfaceRaised} />
    <Caption testID="adapter-filter-result">{filterChanged ? 'Filter committed' : 'Filter waiting'}</Caption>
  </>;
}

function Charts() {
  const [kind, store] = useLocalStore<'line' | 'column'>(() => 'line');
  return <>
    <Button title="Show column chart" testID="adapter-chart-column" onPress={() => store.set('column')} />
    <NativeChart kind={kind} series={series} colors={chartColors} height={180}
      xAxisLabel="Stage" yAxisLabel="Milliseconds" />
  </>;
}

export default function App() {
  const [section, store] = useLocalStore<Section>(() => 'controls');
  return <SafeAreaProvider><SafeAreaView style={{ flex: 1 }} {...{className:'bg-surface-raised'}}>
    <View style={{ paddingHorizontal: 12 }}>
      <Caption testID="adapter-ready">Expo 59 installed adapter qualification</Caption>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {sections.map(name => <Button key={name} title={'Probe ' + name}
          testID={'adapter-section-' + name} onPress={() => store.set(name)} />)}
      </View>
    </View>
    <ScrollView contentContainerStyle={{ padding: 12, gap: 12 }}>
      {section === 'controls' ? <Controls /> : section === 'navigation' ? <Navigation />
        : section === 'instruments' ? <Instruments /> : <Charts />}
    </ScrollView>
  </SafeAreaView></SafeAreaProvider>;
}

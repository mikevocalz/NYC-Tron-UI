import { useRef, type ComponentType, type ComponentRef, type RefObject } from 'react';
import { Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Button as RootButton } from '@nyc-tron/ui';
import { Button as DirectButton } from '@nyc-tron/ui/components/Button';
import { useLocalStore } from '@nyc-tron/ui/components/useLocalStore';
import { Switch } from '@nyc-tron/ui/components/forms/Switch';
import { Checkbox } from '@nyc-tron/ui/components/forms/Checkbox';
import { RadioGroup, RadioGroupItem } from '@nyc-tron/ui/components/forms/Radio';
import { OptionPicker } from '@nyc-tron/ui/components/forms/OptionPicker';
import { Textarea } from '@nyc-tron/ui/components/forms/Textarea';
import { CircularProgress } from '@nyc-tron/ui/components/feedback/CircularProgress';
import { ProgressBar } from '@nyc-tron/ui/components/feedback/ProgressBar';
import { Spinner } from '@nyc-tron/ui/components/feedback/Spinner';
import { ToastProvider, useToast } from '@nyc-tron/ui/components/feedback/Toast';
import { AlertDialog } from '@nyc-tron/ui/components/overlays/AlertDialog';
import { Dialog } from '@nyc-tron/ui/components/overlays/Dialog';
import { Lightbox } from '@nyc-tron/ui/components/overlays/Lightbox';
import { Sheet } from '@nyc-tron/ui/components/overlays/Sheet';

type Mode = 'direct' | 'root';
type Group = 'choices' | 'feedback' | 'overlays';
const icon = require('./assets/icon.png') as number;
const photos = [
  { src: icon, width: 128, height: 128, alt: 'First archive logo' },
  { src: icon, width: 128, height: 128, alt: 'Second archive logo' },
];
const menu = [
  { key: 'choices', title: 'Choice controls' },
  { key: 'feedback', title: 'Feedback controls' },
  { key: 'overlays', title: 'Overlay controls' },
] as const;

function RouteLink({ title, testID, onPress }: { title: string; testID: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} testID={testID}
    onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
    <Text {...{className:'text-text'}}>{title}</Text>
  </Pressable>;
}
function Result({ id, text }: { id: string; text: string }) {
  return <Text testID={id} {...{className:'text-text'}}>{text}</Text>;
}

function Choices({ noteRef }: { noteRef: RefObject<ComponentRef<typeof Textarea> | null> }) {
  const [value, store] = useLocalStore(() => ({ sync: false, receipts: false, period: 'week', format: 'text', note: '' }));
  const update = (patch: Partial<typeof value>) => store.set(previous => ({ ...previous, ...patch }));
  return <>
    <Switch accessibilityLabel="Sync this copy" testID="ui59-switch" value={value.sync} onValueChange={sync => update({ sync })} />
    <Result id="ui59-switch-result" text={value.sync ? 'Sync on' : 'Sync off'} />
    <Checkbox accessibilityLabel="Send receipts" testID="ui59-checkbox" checked={value.receipts} onCheckedChange={receipts => update({ receipts })} />
    <Result id="ui59-checkbox-result" text={value.receipts ? 'Receipts on' : 'Receipts off'} />
    <RadioGroup label="Report period" value={value.period} onValueChange={period => update({ period })} orientation="horizontal">
      <RadioGroupItem label="Weekly" value="week" />
      <RadioGroupItem label="Monthly" value="month" testID="ui59-radio-month" />
    </RadioGroup>
    <Result id="ui59-radio-result" text={value.period === 'month' ? 'Period monthly' : 'Period weekly'} />
    <OptionPicker label="Export format" value={value.format} onValueChange={format => update({ format })}
      options={[{ value: 'text', label: 'Plain text' }, { value: 'json', label: 'JSON format' }]} />
    <Result id="ui59-picker-result" text={value.format === 'json' ? 'Format JSON' : 'Format text'} />
    <Textarea ref={noteRef} accessibilityLabel="Archive note" testID="ui59-note" value={value.note} rows={2}
      placeholder="Archive note" maxLength={20} onChangeText={note => update({ note })} />
    <Result id="ui59-note-result" text={`Note: ${value.note || 'empty'}`} />
  </>;
}

function Feedback({ Button }: { Button: typeof DirectButton }) {
  const [value, store] = useLocalStore(() => ({ progress: 20, action: false }));
  const toast = useToast();
  return <>
    <Spinner label="Preparing archive" testID="ui59-spinner" />
    <ProgressBar label="Archive progress" accessibilityLabel="Linear archive progress" showValue value={value.progress} testID="ui59-progress"
      valueText={progress => `Linear ${progress} percent`} />
    <CircularProgress label="Circular archive progress" value={value.progress} testID="ui59-circular"
      valueText={progress => `Circular ${progress} percent`} />
    <Result id="ui59-progress-result" text={`Progress ${value.progress}`} />
    <Button title="Advance progress" testID="ui59-advance" onPress={() => store.set(state => ({ ...state, progress: 65 }))} />
    <Button title="Show archive toast" testID="ui59-toast" onPress={() => toast.show({
      title: 'Archive saved',
      duration: Infinity,
      action: { label: 'Inspect archive', onPress: () => store.set(state => ({ ...state, action: true })) },
    })} />
    <Result id="ui59-toast-result" text={value.action ? 'Archive inspected' : 'Archive not inspected'} />
  </>;
}

function Overlays({ Button }: { Button: typeof DirectButton }) {
  const [state, store] = useLocalStore(() => ({ overlay: '' as '' | 'dialog' | 'alert' | 'sheet' | 'lightbox', result: '' }));
  const show = (overlay: typeof state.overlay) => store.set(previous => ({ ...previous, overlay }));
  const respond = (result: string) => store.set({ overlay: '', result });
  return <>
    <Button title="Open archive dialog" testID="ui59-open-dialog" onPress={() => show('dialog')} />
    <Button title="Open archive alert" testID="ui59-open-alert" onPress={() => show('alert')} />
    <Button title="Open archive sheet" testID="ui59-open-sheet" onPress={() => show('sheet')} />
    <Button title="Open archive gallery" testID="ui59-open-lightbox" onPress={() => show('lightbox')} />
    <Result id="ui59-overlay-result" text={state.result || 'No modal action'} />
    <Dialog open={state.overlay === 'dialog'} onOpenChange={open => { if (!open) show(''); }}
      title="Archive details" description="Inspect the packed archive.">
      <Button title="Accept archive details" testID="ui59-dialog-action" onPress={() => respond('Details accepted')} />
    </Dialog>
    <AlertDialog open={state.overlay === 'alert'} onOpenChange={open => { if (!open) show(''); }}
      title="Discard the temporary archive?" confirmLabel="Discard archive" cancelLabel="Keep archive" tone="danger"
      onConfirm={() => respond('Archive discarded')} onCancel={() => respond('Archive kept')} />
    <Sheet open={state.overlay === 'sheet'} onOpenChange={open => { if (!open) respond('Sheet closed'); }}
      title="Archive tools" testID="ui59-sheet" closeLabel="Close archive tools">
      <Text>Archive tools content</Text>
    </Sheet>
    <Lightbox open={state.overlay === 'lightbox'} title="Archive images" images={photos}
      onClose={() => respond('Gallery closed')} labels={{ close: 'Close archive gallery', next: 'Next archive image' }} />
  </>;
}

function ProbeScreen({ mode }: { mode: Mode }) {
  const noteRef = useRef<ComponentRef<typeof Textarea>>(null);
  const Button = mode === 'root' ? RootButton : DirectButton;
  const [group, store] = useLocalStore<Group>(() => 'choices');
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
      {menu.map(item => <Button key={item.key} title={item.title} testID={`ui59-group-${item.key}`} onPress={() => store.set(item.key)} />)}
      {/* The multiline keyboard can cover controls inside the scrolling form. */}
      {group === 'choices' && <Button title="Finish note" testID="ui59-finish-note"
        onPress={() => { noteRef.current?.blur(); Keyboard.dismiss(); }} />}
    </View>
    <View style={{ flex: 1 }}>
      <ToastProvider placement="bottom">
        <ScrollView key={group} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, padding: 12 }}>
          {group === 'choices' ? <Choices noteRef={noteRef} />
            : group === 'feedback' ? <Feedback Button={Button} />
              : <Overlays Button={Button} />}
        </ScrollView>
      </ToastProvider>
    </View>
  </>;
}

export function Expo59QualificationApp({ Main }: { Main: ComponentType }) {
  const [view, store] = useLocalStore<{ open: boolean; mode: Mode }>(() => ({ open: false, mode: 'direct' }));
  return <SafeAreaProvider><SafeAreaView edges={['top']} style={{ flex: 1 }} {...{className:'bg-surface'}}>
    {!view.open ? <>
      <RouteLink title="Open Expo UI qualification" testID="ui59-enter"
        onPress={() => store.set(previous => ({ ...previous, open: true }))} />
      <View style={{ flex: 1 }}><Main /></View>
    </> : <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {(['direct', 'root'] as const).map(mode => <RouteLink key={mode} title={`Expo UI ${mode} mode`}
          testID={`ui59-mode-${mode}`} onPress={() => store.set({ open: true, mode })} />)}
      </View>
      <Result id="ui59-active-mode" text={`Expo UI probe: ${view.mode} base imports; direct Expo UI leaves`} />
      <ProbeScreen key={view.mode} mode={view.mode} />
    </>}
  </SafeAreaView></SafeAreaProvider>;
}

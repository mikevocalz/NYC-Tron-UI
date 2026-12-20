import { useRef } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { Button } from '../../packages/ui/src/components/Button';
import { SegmentedControl } from '../../packages/ui/src/components/SegmentedControl';
import { Select } from '../../packages/ui/src/components/Select';
import { TabBar } from '../../packages/ui/src/components/TabBar';
import { Badge } from '../../packages/ui/src/components/feedback/Badge';
import { ProgressBar } from '../../packages/ui/src/components/feedback/ProgressBar.web';
import { Spinner } from '../../packages/ui/src/components/feedback/Spinner.web';
import { CurrencyInput, decimalCurrencyCodec } from '../../packages/ui/src/components/forms/CurrencyInput';
import { OTPInput } from '../../packages/ui/src/components/forms/OTPInput';
import { Radio, RadioGroup, RadioGroupItem } from '../../packages/ui/src/components/forms/Radio.web';
import { SearchBar } from '../../packages/ui/src/components/forms/SearchBar';
import { SettingSwitch } from '../../packages/ui/src/components/forms/SettingSwitch';
import { YearGrid } from '../../packages/ui/src/components/forms/YearGrid';

// Isolate each preview, even when the same control appears twice on a page.
export function useValue<T>(initial: T) {
  const ref = useRef<StoreApi<T> | null>(null);
  const store = ref.current ??= createStore<T>(() => initial);
  return [useStore(store), (next: T) => store.setState(next, true)] as const;
}

const prices = decimalCurrencyCodec({ fractionDigits: 2 });

function Preview({ name }: { name: string }) {
  const [choice, choose] = useValue(({ Select: 'Brooklyn', TabBar: 'Inbox', SegmentedControl: 'Week' } as Record<string,string>)[name] ?? 'day');
  const [text, edit] = useValue('');
  const [price, setPrice] = useValue<string | null>('1250');
  const [enabled, toggle] = useValue(true);
  const [year, setYear] = useValue(2026);
  const [progress, advance] = useValue(60);
  switch (name) {
    case 'SegmentedControl':
      return <SegmentedControl aria-label="Time range" options={['Day','Week','Month'].map(label => ({ label, value: label }))} value={choice} onChange={choose} />;
    case 'Select':
      return <Select label="Borough" options={['Bronx','Brooklyn','Manhattan','Queens','Staten Island'].map(value => ({ value }))} value={choice} onValueChange={choose} />;
    case 'TabBar':
      return <TabBar aria-label="Mail" density="compact" tabs={['Inbox','Sent','Drafts'].map(key => ({ key, label: key, active: key === choice, onPress: () => choose(key) }))} />;
    case 'Radio':
    case 'RadioGroup':
    case 'RadioGroupItem': {
      const Item = name === 'Radio' ? Radio : RadioGroupItem;
      return <RadioGroup label="Delivery" value={choice} onValueChange={choose}>
        <Item value="day" label="Daytime" />
        <Item value="evening" label="Evening" />
      </RadioGroup>;
    }
    case 'SettingSwitch':
      return <SettingSwitch label="Push notifications" styled disabled={false} on={enabled} onChange={toggle} />;
    case 'CurrencyInput':
      return <CurrencyInput id="price" label="Price (USD)" codec={prices} invalidAmountText="Enter an amount with up to two decimal places." value={price} onValueChange={setPrice} />;
    case 'OTPInput':
      return <OTPInput id="code" label="Sample code" placeholder="123456" value={text} onValueChange={edit} />;
    case 'SearchBar':
      return <SearchBar label="Search stations" placeholder="Grand Central" value={text} onChangeText={edit} />;
    case 'YearGrid':
      return <YearGrid groupLabel="Year" minYear={2020} maxYear={2029} step="year" value={year} onChange={setYear} />;
    case 'ProgressBar':
      return <>
        <ProgressBar label="Upload" value={progress} showValue />
        <Button title={progress === 100 ? 'Reset' : 'Advance'} onPress={() => advance(progress === 100 ? 0 : progress + 20)} />
      </>;
    case 'Badge': return <Badge label="Connected" tone="success" />;
    case 'Spinner': return <Spinner label="Loading messages" size="lg" />;
    default: return null;
  }
}

export function Fixture({ name }: { name: string }) {
  return <Preview key={name} name={name} />;
}

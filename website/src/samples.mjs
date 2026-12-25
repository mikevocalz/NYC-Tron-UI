function sample(path, names, initial, jsx) {
  const type = names.startsWith('CurrencyInput') ? 'string | null' : typeof initial;
  const imports = [
    initial !== undefined && 'import { useMemo } from "react";\nimport { createStore, useStore } from "zustand";',
    names === 'ProgressBar' && 'import { Button } from "@nyc-tron/ui/components/Button";',
    `import { ${names} } from "@nyc-tron/ui/components/${path}";`,
  ].filter(Boolean).join('\n');
  const state = initial !== undefined
    ? `  const store = useMemo(() => createStore<${type}>(() => ${JSON.stringify(initial)}), []);\n  const value = useStore(store);\n  const setValue = (next: ${type}) => store.setState(next, true);\n\n`
    : '';
  return `${imports}\n\nexport default function Example() {\n${state}  return (\n    ${jsx.replaceAll('\n', '\n    ')}\n  );\n}`;
}

const radioSample = (item) => sample('forms/Radio', 'RadioGroup, ' + item, 'day',
  `<RadioGroup label="Delivery" value={value} onValueChange={setValue}>
  <${item} value="day" label="Daytime" />
  <${item} value="evening" label="Evening" />
</RadioGroup>`);

export const samples = {
  SegmentedControl: sample('SegmentedControl', 'SegmentedControl', 'Week',
    `<SegmentedControl
  aria-label="Time range"
  options={["Day", "Week", "Month"].map(label => ({ label, value: label }))}
  value={value}
  onChange={setValue}
/>`),
  Select: sample('Select', 'Select', 'Brooklyn',
    `<Select
  label="Borough"
  options={["Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"]
    .map(value => ({ value }))}
  value={value}
  onValueChange={setValue}
/>`),
  TabBar: sample('TabBar', 'TabBar', 'Inbox',
    `<TabBar aria-label="Mail" density="compact"
  tabs={["Inbox", "Sent", "Drafts"].map(key => ({
    key, label: key, active: key === value,
    onPress: () => setValue(key),
  }))}
/>`),
  Radio: radioSample('Radio'),
  RadioGroup: radioSample('RadioGroupItem'),
  RadioGroupItem: radioSample('RadioGroupItem'),
  SettingSwitch: sample('forms/SettingSwitch', 'SettingSwitch', true,
    `<SettingSwitch label="Push notifications" styled disabled={false}
  on={value} onChange={setValue} />`),
  CurrencyInput: sample('forms/CurrencyInput', 'CurrencyInput, decimalCurrencyCodec', '1250',
    `<CurrencyInput id="price" label="Price (USD)"
  codec={decimalCurrencyCodec({ fractionDigits: 2 })}
  invalidAmountText="Enter an amount with up to two decimal places."
  value={value} onValueChange={setValue} />`),
  OTPInput: sample('forms/OTPInput', 'OTPInput', '',
    `<OTPInput id="code" label="Sample code" placeholder="123456"
  value={value} onValueChange={setValue} />`),
  SearchBar: sample('forms/SearchBar', 'SearchBar', '',
    `<SearchBar label="Search stations" placeholder="Grand Central"
  value={value} onChangeText={setValue} />`),
  YearGrid: sample('forms/YearGrid', 'YearGrid', 2026,
    `<YearGrid groupLabel="Year" minYear={2020} maxYear={2029}
  step="year" value={value} onChange={setValue} />`),
  ProgressBar: sample('feedback/ProgressBar', 'ProgressBar', 60,
    `<>
  <ProgressBar label="Upload" value={value} showValue />
  <Button title={value === 100 ? "Reset" : "Advance"}
    onPress={() => setValue(value === 100 ? 0 : value + 20)} />
</>`),
  Badge: sample('feedback/Badge', 'Badge', undefined, '<Badge label="Connected" tone="success" />'),
  Spinner: sample('feedback/Spinner', 'Spinner', undefined, '<Spinner label="Loading messages" size="lg" />'),
};

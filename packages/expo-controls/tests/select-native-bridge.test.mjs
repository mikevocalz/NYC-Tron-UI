import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from '@typescript/typescript6';

function evaluate(filename, mocks) {
  const filenameUrl = new URL('../src/components/' + filename, import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(filenameUrl, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const exports = {};
  const element = (type, props) => ({ type, props });
  vm.runInNewContext(outputText, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx: element, jsxs: element };
      assert.ok(Object.hasOwn(mocks, name), name);
      return mocks[name];
    },
  });
  return exports;
}

const onValueChange = () => {};
const options = [{ value: 'rail', label: 'Rail' }, { value: 'bus', label: 'Bus' }];
const props = { label: 'Mode', value: 'rail', options, onValueChange, testID: 'mode-select' };
const { Select } = evaluate('Select.native.tsx', {
  'react-native': { View: 'View', Text: 'Text' },
  '@nyc-tron/ui/components/Select': {
    Select: 'TokenSelect',
    selectOptions: ({ options, groups }) => options ?? groups.flatMap(group => group.options),
  },
  './NativeDropdown.native.tsx': { NativeDropdown: 'NativeDropdown' },
});

test('the platform bridge preserves root styling and sends the message to the picker', () => {
  const style = { marginTop: 10 };
  const onLayout = () => {};
  const view = Select({ ...props, style, onLayout, className: 'field',
    accessibilityLabel: 'Travel mode', accessibilityHint: 'Choose a route',
    errorText: 'Select a supported mode', hint: 'Choose one' });
  assert.equal(view.props.style, style);
  assert.equal(view.props.onLayout, onLayout);
  assert.match(view.props.className, /\bfield\b/);
  const [picker, message] = view.props.children;
  assert.equal(picker.type, 'NativeDropdown');
  assert.equal(picker.props.testID, props.testID);
  assert.equal(picker.props.accessibilityLabel, 'Travel mode');
  assert.equal(picker.props.accessibilityHint, 'Choose a route. Select a supported mode');
  assert.equal(message.props.accessibilityRole, 'alert');
  assert.equal(message.props.children, 'Select a supported mode');
});

test('unsupported trigger presentation and unselectable rows preserve the shared contract', () => {
  for (const overrides of [
    { unstyled: true }, { triggerClassName: 'min-h-16' }, { value: '' },
    { options: [options[0], { ...options[1], disabled: true }] },
  ]) {
    const input = { ...props, ...overrides };
    const view = Select(input);
    assert.equal(view.type, 'TokenSelect');
    assert.equal(view.props.onValueChange, onValueChange);
    for (const [key, value] of Object.entries(overrides)) assert.equal(view.props[key], value);
  }
});

test('grouped picker preserves headings and does not announce identical help twice', () => {
  const view = Select({ ...props, options: undefined, groups: [{ heading: 'Transit', options }],
    hint: 'Choose one', accessibilityHint: 'Choose one' });
  const picker = view.props.children[0];
  assert.equal(picker.props.groups[0].heading, 'Transit');
  assert.equal(picker.props.groups[0].options.length, 2);
  assert.equal(picker.props.accessibilityHint, 'Choose one');
});

test('the aria-label alias names the platform picker, not its layout view', () => {
  const view = Select({ ...props, 'aria-label': 'Transport', accessibilityLabel: 'Travel mode' });
  const picker = view.props.children[0];
  assert.equal(view.props['aria-label'], undefined);
  assert.equal(picker.props.label, 'Mode');
  assert.equal(picker.props.accessibilityLabel, 'Transport');
});

test('verified Expo modifiers attach help to the iOS and Android interactive elements', () => {
  const Platform = { OS: 'ios' };
  const modifier = name => value => ({ name, value });
  const { NativeDropdown } = evaluate('NativeDropdown.native.tsx', {
    react: { useEffect() {}, useRef: current => ({ current }) },
    'react-native': { Platform, View: 'View', Text: 'Text' },
    zustand: { useStore: (store, select) => select(store.getState()) },
    'zustand/vanilla': { createStore: init => ({ getState: init }) },
    '@expo/ui': { Host: 'Host' },
    '@expo/ui/swift-ui': { Picker: 'SwiftPicker', Text: 'SwiftText', Section: 'SwiftSection' },
    '@expo/ui/swift-ui/modifiers': {
      accessibilityHint: modifier('accessibilityHint'), accessibilityLabel: modifier('accessibilityLabel'), disabled: modifier('disabled'),
      pickerStyle: modifier('pickerStyle'), tag: modifier('tag'),
    },
    '@expo/ui/jetpack-compose': {
      ExposedDropdownMenuBox: 'MenuBox', ExposedDropdownMenu: 'Menu', TextField: 'Anchor',
      Text: 'ComposeText', DropdownMenuItem: { Text: 'ItemText' },
    },
    '@expo/ui/jetpack-compose/modifiers': {
      menuAnchor: modifier('menuAnchor'), onVisibilityChanged: modifier('visibility'),
      semantics: modifier('semantics'), testID: modifier('testID'),
    },
    '@nyc-tron/ui/components/Select': { Select: 'TokenSelect' },
    './NativeDropdown.types.ts': {
      dropdownOptions: props => props.options, joinDropdownClasses: (...parts) => parts.filter(Boolean).join(' '),
      validateDropdownOptions() {}, dropdownOptionLabel: option => option.label ?? option.value,
      selectedOptionLabel: (value, items) => items.find(option => option.value === value).label,
    },
  });
  const input = { ...props, accessibilityLabel: 'Travel mode', accessibilityHint: 'Choose a route' };
  const pickerFor = platform => {
    Platform.OS = platform;
    return NativeDropdown(input).props.children[1].props.children;
  };
  const picker = pickerFor('ios');
  assert.equal(picker.type, 'SwiftPicker');
  assert.equal(picker.props.label, 'Mode');
  assert.equal(picker.props.modifiers.find(entry => entry.name === 'accessibilityLabel').value, 'Travel mode');
  assert.equal(picker.props.selection, 'rail');
  assert.equal(picker.props.modifiers.find(entry => entry.name === 'accessibilityHint').value, 'Choose a route');
  const composeElement = pickerFor('android');
  const anchor = composeElement.type(composeElement.props).props.children[0];
  assert.equal(anchor.type, 'Anchor');
  assert.equal(anchor.props.modifiers.find(entry => entry.name === 'semantics').value.contentDescription,
    'Travel mode. Choose a route');
  assert.equal(anchor.props.modifiers.find(entry => entry.name === 'testID').value, props.testID);
});

test('description and error are the canonical names; hint and errorText still work', () => {
  for (const [extra, message, alert] of [
    [{ description: 'Choose one' }, 'Choose one', false], [{ hint: 'Choose one' }, 'Choose one', false],
    [{ error: 'Select a mode' }, 'Select a mode', true], [{ errorText: 'Select a mode' }, 'Select a mode', true],
    [{ description: 'New', hint: 'Old' }, 'New', false], [{ error: 'New', errorText: 'Old' }, 'New', true],
  ]) {
    const [picker, shown] = Select({ ...props, ...extra }).props.children;
    assert.equal(picker.props.accessibilityHint, message, JSON.stringify(extra));
    assert.equal(shown.props.children, message);
    assert.equal(shown.props.accessibilityRole === 'alert', alert);
  }
});

test('NativeDropdown takes Select option shapes and keeps unavailable rows in the token Select', async () => {
  const types = await import('../src/components/NativeDropdown.types.ts');
  // A missing label shows the value; a blank label is still rejected.
  types.validateDropdownOptions('rail', [{ value: 'rail' }, { value: 'bus', label: 'Bus' }]);
  assert.throws(() => types.validateDropdownOptions('rail', [{ value: 'rail', label: ' ' }]), TypeError);
  assert.equal(types.selectedOptionLabel('rail', [{ value: 'rail' }]), 'rail');
  assert.equal(types.dropdownOptionLabel({ value: 'bus', label: 'Bus' }), 'Bus');
  const Platform = { OS: 'ios' };
  const noop = () => ({});
  const { NativeDropdown } = evaluate('NativeDropdown.native.tsx', {
    react: { useEffect() {}, useRef: current => ({ current }) },
    'react-native': { Platform, View: 'View', Text: 'Text' },
    zustand: { useStore: (store, select) => select(store.getState()) },
    'zustand/vanilla': { createStore: init => ({ getState: init }) },
    '@expo/ui': { Host: 'Host' },
    '@expo/ui/swift-ui': { Picker: 'SwiftPicker', Text: 'SwiftText', Section: 'SwiftSection' },
    '@expo/ui/swift-ui/modifiers': { accessibilityHint: noop, accessibilityLabel: noop, disabled: noop, pickerStyle: noop, tag: noop },
    '@expo/ui/jetpack-compose': { ExposedDropdownMenuBox: 'MenuBox', ExposedDropdownMenu: 'Menu', TextField: 'Anchor', Text: 'ComposeText', DropdownMenuItem: { Text: 'ItemText' }, HorizontalDivider: 'Divider' },
    '@expo/ui/jetpack-compose/modifiers': { menuAnchor: noop, onVisibilityChanged: noop, semantics: noop, testID: noop, padding: noop },
    '@nyc-tron/ui/components/Select': { Select: 'TokenSelect' },
    './NativeDropdown.types.ts': types,
  });
  const plain = NativeDropdown({ label: 'Mode', value: 'rail', onValueChange, options: [{ value: 'rail' }, { value: 'bus' }] });
  const picker = plain.props.children[1].props.children;
  assert.equal(picker.type, 'SwiftPicker');
  assert.deepEqual(picker.props.children.map(item => item.props.children), ['rail', 'bus']);
  const locked = NativeDropdown({ label: 'Mode', value: 'rail', onValueChange, options: [{ value: 'rail' }, { value: 'bus', disabled: true }] });
  assert.equal(locked.type, 'TokenSelect');
  assert.equal(locked.props.options[1].disabled, true);
  for (const file of ['NativeDropdown.tsx', 'NativeDropdown.native.tsx', 'NativeDropdown.shared.tsx'])
    assert.match(readFileSync(new URL('../src/components/' + file, import.meta.url), 'utf8'), /@deprecated Use `Select` from `@nyc-tron\/expo-controls\/Select`/, file);
});

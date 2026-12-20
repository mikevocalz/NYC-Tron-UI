import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from '@typescript/typescript6';

const uiRequire = createRequire(new URL('../../packages/ui/package.json', import.meta.url));
const React = uiRequire('react');
const source = new URL('../../packages/macos-appkit/spark/src/sidebar.tsx', import.meta.url);

function load(available = true) {
  const requirements = [];
  const SparkSidebar = () => undefined;
  const SparkSidebarItem = () => undefined;
  const mocks = {
    react: React,
    'react/jsx-runtime': uiRequire('react/jsx-runtime'),
    '@legendapp/spark/ui/sidebar': {
      Sidebar: SparkSidebar, SidebarItem: SparkSidebarItem, getSidebarAvailability: () => ({ available }),
    },
    './native-availability.ts': { requireAppKit: (component, capability) => {
      requirements.push(component);
      if (!capability.available) throw new Error('Unavailable AppKit ' + component);
    } },
  };
  const code = ts.transpileModule(readFileSync(source, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  runInNewContext(code, { exports, require: id => { assert.ok(mocks[id], id); return mocks[id]; } }, { filename: source.pathname });
  return { ...exports, SparkSidebar, SparkSidebarItem, requirements };
}

// Spark 0.0.11 performs this identity check before React renders its children.
function inspectRows(children, identity) {
  return React.Children.toArray(children).flatMap(row => {
    if (row.type === React.Fragment) return inspectRows(row.props.children, identity);
    assert.equal(row.type, identity, 'Spark requires the exact upstream SidebarItem element type');
    return [row];
  });
}

test('direct and fragmented Tron rows cross the Spark identity boundary with intact props and keys', () => {
  const { Sidebar, SidebarItem, SparkSidebar, SparkSidebarItem, requirements } = load();
  const ref = React.createRef();
  const onContextMenu = () => {};
  const onSelectionChange = () => {};
  const itemContent = React.createElement('Text', null, 'Preferences');
  const row = (id, props = {}) => React.createElement(SidebarItem, { id, key: id, ...props });
  const data = first => ({
    selectedId: 'preferences', onSelectionChange,
    children: [
      row(first),
      React.createElement(React.Fragment, { key: 'settings' }, null,
        row('preferences', {
          ref, onContextMenu, rowHeight: 'auto', testID: 'sidebar-preferences', accessibilityLabel: 'Preferences',
          style: { justifyContent: 'center' }, children: itemContent,
        }),
        row('unavailable', { selectable: false })),
    ],
  });
  const first = Sidebar(data('document'));
  assert.deepEqual(requirements, ['Sidebar']);
  assert.equal(first.type, SparkSidebar);
  assert.equal(first.props.onSelectionChange, onSelectionChange);
  assert.equal(first.props.selectedId, 'preferences');
  const rows = inspectRows(first.props.children, SparkSidebarItem);
  assert.deepEqual(rows.map(row => row.props.id), ['document', 'preferences', 'unavailable']);
  assert.deepEqual({ ...rows[1].props }, { id: 'preferences', ref, onContextMenu, rowHeight: 'auto',
    testID: 'sidebar-preferences', accessibilityLabel: 'Preferences', style: { justifyContent: 'center' }, children: itemContent });
  assert.equal(rows[2].props.selectable, false);
  const second = inspectRows(Sidebar(data('bookmarks')).props.children, SparkSidebarItem);
  assert.notEqual(second[0].key, rows[0].key);
  assert.equal(second[1].key, rows[1].key);
  assert.equal(second[2].key, rows[2].key);
});

test('data mode passes its original array through and invalid children still reach Spark validation', () => {
  const { Sidebar, SparkSidebar, SparkSidebarItem } = load();
  const items = [{ id: 'document', label: 'Document' }];
  const props = { items, selectedId: 'document', onSelectionChange: () => {} };
  const data = Sidebar(props);
  assert.equal(data.type, SparkSidebar);
  assert.equal(data.props.items, items);
  assert.equal(data.props.children, undefined);
  const invalid = Sidebar({ selectedId: null, onSelectionChange: () => {}, children: React.createElement('View') });
  assert.throws(() => inspectRows(invalid.props.children, SparkSidebarItem), /exact upstream SidebarItem/);
});

test('unavailable hosts still reject Sidebar and the standalone SidebarItem export', () => {
  const { Sidebar, SidebarItem } = load(false);
  assert.throws(() => Sidebar({ selectedId: null, onSelectionChange: () => {}, children: null }), /Unavailable AppKit Sidebar$/);
  assert.throws(() => SidebarItem({ id: 'document' }), /Unavailable AppKit SidebarItem$/);
});

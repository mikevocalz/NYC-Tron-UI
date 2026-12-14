import { AppRegistry, Text, View } from 'react-native';
import { create } from 'zustand';
import { Button } from '../../../src/components/Button.tsx';

const usePresses = create<{ count: number }>(() => ({ count: 0 }));
const recordPress = () => usePresses.setState(({ count }) => ({ count: count + 1 }));

function ButtonTargetFixture() {
  const count = usePresses(state => state.count);
  return <View style={{ alignItems: 'flex-start', gap: 12, padding: 24 }}>
    <Button title="Small default" size="sm" onPress={recordPress} />
    <Button title="Compact action" targetSize={32} onPress={recordPress} />
    <Button title="Target floor" targetSize={44} style={{ minWidth: 30, minHeight: 30 }} onPress={recordPress} />
    <Button title="Larger target" targetSize={52} style={() => ({ minWidth: 100, minHeight: 30 })} onPress={recordPress} />
    <Button title="Nonfinite target" targetSize={Number.NaN} onPress={recordPress} />
    <Button title="No recipe" size="lg" unstyled disabled testID="plain"
      icon={<Text testID="plain-icon">+</Text>} onPress={recordPress} />
    <Button title="Already saving" unstyled loading testID="busy" onPress={recordPress} />
    <Button title="Visible title" accessibilityLabel="Custom action" testID="custom" unstyled targetSize={32}
      className="rounded-full bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus"
      labelClassName="font-medium" iconClassName="self-end"
      icon={<Text testID="custom-icon">+</Text>} style={{ paddingHorizontal: 12 }} onPress={recordPress} />
    <Button title="Secondary action" variant="secondary" onPress={recordPress} />
    <Button title="Ghost action" variant="ghost" onPress={recordPress} />
    <Button title="Danger action" variant="danger" onPress={recordPress} />
    <View style={{ alignItems: 'flex-start', width: 200, height: 120 }}>
      <Button title="Do" accessibilityLabel="Wide percentage target" unstyled
        style={{ minWidth: '80%', minHeight: '80%' }} onPress={recordPress} />
    </View>
    <View style={{ alignItems: 'flex-start', width: 40, height: 40 }}>
      <Button title="Do" accessibilityLabel="Narrow percentage target" unstyled targetSize={48}
        style={() => [{ minWidth: '25%' }, { minWidth: '80%', minHeight: '80%' }]} onPress={recordPress} />
    </View>
    <View style={{ alignItems: 'flex-start', width: 200 }}>
      <Button title="Do" accessibilityLabel="Calculated target" unstyled
        style={{ minWidth: 'calc(80% - 4px)', minHeight: '4rem' }} onPress={recordPress} />
    </View>
    <Text testID="button-presses">{count}</Text>
  </View>;
}

document.documentElement.dataset.theme =
  new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
AppRegistry.registerComponent('button-target', () => ButtonTargetFixture);
AppRegistry.runApplication('button-target', { rootTag: document.getElementById('root') });

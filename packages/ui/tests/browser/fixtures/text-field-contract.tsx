import { useRef, type ComponentRef } from 'react';
import { AppRegistry, Pressable, Text, TextInput, View } from 'react-native';
import { TextField } from '../../../src/components/TextField.tsx';

function TextFieldContract() {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return <View style={{ padding: 16 }}>
    <Pressable accessibilityRole="button" onPress={() => input.current?.focus()}><Text>Focus receipt email</Text></Pressable>
    <TextField ref={input} id="receipt-email" label="Email" defaultValue="ada@example.com"
      accessibilityLabel="Email for receipts" accessibilityHint="Use an inbox you can check."
      helperText="Your address is not shown on your profile." testID="receipt-email"
      className="tracking-wide" inputClassName="font-mono" style={{ paddingTop: 2 }} />
    <Text nativeID="billing-external-label">Billing reference</Text>
    <Text nativeID="billing-instructions">Find it on your statement.</Text>
    <TextField id="billing" label="Reference" accessibilityLabel="Reference code"
      accessibilityLabelledBy="billing-external-label" errorText="Enter the full reference." testID="billing"
      {...{ 'aria-describedby': 'billing-instructions' }} />
    <TextField id="helper-only" label="Account alias" helperText="Use at least three letters."
      defaultValue="Ada" testID="helper-only" />
  </View>;
}

if (new URLSearchParams(window.location.search).get('theme') === 'dark') {
  document.documentElement.dataset.theme = 'dark';
}
AppRegistry.registerComponent('text-field-contract', () => TextFieldContract);
AppRegistry.runApplication('text-field-contract', { rootTag: document.getElementById('root') });

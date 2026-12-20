import { ScrollView, Text, View } from "react-native";
import { create } from "zustand";
import { tronLightTheme } from "@nyc-tron/core/presets/tron";
import { Button } from "@nyc-tron/ui/components/Button";
import { Card } from "@nyc-tron/ui/components/Card";
import { Switch } from "@nyc-tron/ui/components/forms/Switch";
import { TextField } from "@nyc-tron/ui/components/TextField";

const { colors, shape } = tronLightTheme;
const initial = { draft: "Studio", name: "Studio", showName: true };
const useWorkspace = create(() => initial);

// Mount as a screen in the QNX host. Edits last for this session only.
export default function App() {
  const { draft, name, showName } = useWorkspace();
  const next = draft.trim();
  const canApply = next.length > 0 && next !== name;
  const apply = () => {
    if (canApply) useWorkspace.setState({ draft: next, name: next });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surfaceSunken }}
      contentContainerStyle={{ padding: 16, alignItems: "center" }}
      keyboardShouldPersistTaps="handled">
      <View style={{ width: "100%", maxWidth: 560, gap: 16 }}>
        <Text accessibilityRole="header" style={{ fontSize: 24, color: colors.text }}>
          Workspace settings
        </Text>
        <Card style={{ padding: 16, gap: 12, backgroundColor: colors.surfaceRaised,
          borderRadius: shape.cardRadius, borderWidth: shape.borderWidth, borderColor: colors.border }}>
          <TextField id="workspace-name" testID="qnx-name" label="Workspace name"
            value={draft} onChangeText={value => useWorkspace.setState({ draft: value })}
            style={{ minHeight: 44, color: colors.text, backgroundColor: colors.surfaceSunken }}
            errorText={next ? undefined : "Enter a workspace name."}
            returnKeyType="done" onSubmitEditing={apply} />
          <Switch testID="qnx-show-name" label="Show name in header" animationMs={0}
            value={showName} onValueChange={value => useWorkspace.setState({ showName: value })} />
          <Button testID="qnx-apply" title="Apply name" disabled={!canApply} onPress={apply} />
          <Button testID="qnx-reset" title="Reset settings" variant="secondary"
            disabled={draft === initial.draft && name === initial.name && showName === initial.showName}
            onPress={() => useWorkspace.setState(initial)} />
        </Card>
        <Text style={{ color: colors.textMuted }}>Header preview</Text>
        <Text testID="qnx-preview" accessibilityLiveRegion="polite"
          style={{ fontSize: 20, color: colors.text }}>
          {showName ? name : "Name hidden"}
        </Text>
      </View>
    </ScrollView>
  );
}

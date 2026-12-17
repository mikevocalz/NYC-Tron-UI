import { createRoot } from "react-dom/client";
import { View } from "react-native";
import { Select } from "../../../src/components/Select.tsx";

createRoot(document.getElementById("root")!).render(
  <View>
    <Select
      label="Transit"
      accessibilityLabel="Travel mode"
      errorText="Select an available mode."
      options={[{ value: "rail", label: "Rail" }, { value: "bus", label: "Bus" }]}
      value="rail"
      onValueChange={() => {}}
      unstyled
      triggerClassName="px-3"
      testID="transit-mode"
    />
    <Select
      label="Station"
      options={Array.from({ length: 50 }, (_, i) => ({ value: String(i), label: `Station ${i}`, disabled: i === 49 }))}
      value="36"
      onValueChange={() => {}}
    />
  </View>,
);

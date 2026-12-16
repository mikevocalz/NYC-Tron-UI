import { AppRegistry, Text, View } from "react-native";
import { create } from "zustand";
import { CalendarDatePicker, CalendarTimePicker } from "@nyc-tron/expo-controls/CalendarDatePicker";
import { Divider } from "@nyc-tron/ui/components/layout/Divider";
import { LoadingSkeleton } from "@nyc-tron/ui/components/feedback/LoadingSkeleton";
const useValues = create(() => ({ date: "2026-12-08", time: "09:15" }));
function Fixture() {
  const { date, time } = useValues();
  return <View style={{ width: "100%", maxWidth: 520, padding: 16, gap: 12 }}>
    <CalendarDatePicker label="Visit date" testID="visit-date" value={date}
      minimumDate="2026-12-01" maximumDate="2026-12-31"
      onChange={next => useValues.setState({ date: next })}/>
    <Divider testID="date-divider" inset={2}/>
    <CalendarTimePicker label="Visit time" testID="visit-time" value={time}
      onChange={next => useValues.setState({ time: next })}/>
    <CalendarDatePicker label="Locked date" testID="locked-date" value={date} disabled onChange={() => { throw new Error("disabled changed"); }}/>
    <LoadingSkeleton testID="loading-placeholder" variant="line"/>
    <Text>{date + " at " + time}</Text>
  </View>;
}
AppRegistry.registerComponent("DashboardControls", () => Fixture);
AppRegistry.runApplication("DashboardControls", { rootTag: document.getElementById("root") });

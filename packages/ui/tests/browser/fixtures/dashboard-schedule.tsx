import { AppRegistry, Text, View } from "react-native";
import { create } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import { DaySchedule } from "@nyc-tron/ui/components/data/DaySchedule";

const useFixture = create(() => ({ day: 2, count: 0, activated: "", timeline: false }));
const records = [
  { id: "alpha", resourceId: "east", resourceLabel: "East", timeZone: "America/New_York",
    title: "Paper review", startMinute: 540, endMinute: 600, status: "Booked" },
  { id: "beta", resourceId: "east", resourceLabel: "East", timeZone: "America/New_York",
    title: "Photo pickup", startMinute: 555, endMinute: 615, status: "Held" },
  { id: "gamma", resourceId: "west", resourceLabel: "West", timeZone: "America/Los_Angeles",
    title: "Remote review", startMinute: 540, endMinute: 570 },
];

function Fixture() {
  const { day, count, activated, timeline } = useFixture();
  const params = new URLSearchParams(location.search);
  return <View style={{ width: "100%", maxWidth: 760, alignSelf: "center" }}>
    <DaySchedule title="Calendar" description="Times use each resource’s local clock."
      entries={day === 2 ? records : []} loading={params.has("loading")} truncated={params.has("truncated")}
      error={params.has("error") ? "Unable to fetch entries." : undefined}
      presentation={timeline ? "timeline" : "agenda"}
      controls={<>
        <Button title={`Day ${day}; select next day`} onPress={() => useFixture.setState({ day: day + 1 })}/>
        <Button title="Toggle timeline" onPress={() => useFixture.setState({ timeline: !timeline })}/>
      </>}
      renderEntryAction={entry => <Button title={`Open ${entry.title}`} variant="secondary"
        onPress={() => useFixture.setState({ activated: entry.id })}/>}
      onRefresh={() => useFixture.setState({ count: count + 1 })}/>
    <Text>{`Refreshes: ${count}; selected: ${activated}`}</Text>
  </View>;
}
AppRegistry.registerComponent("DashboardSchedule", () => Fixture);
AppRegistry.runApplication("DashboardSchedule", { rootTag: document.getElementById("root") });

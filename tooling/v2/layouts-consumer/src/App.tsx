import { useMemo, useRef } from "react";
import { Platform } from "nitro-ui-core";
import { TapGestureRecognizer, Text, View } from "nitro-ui-renderer";
import { resolveNavigationShell, type DeviceFamily } from "@nyc-tron/core/navigation";
import { foldPostureFromRegions } from "@nyc-tron/core/folds";
import { createKeyboardMap } from "@nyc-tron/ui/components/shell/keyboard-map";
import {
  AccessibleView, AdaptivePaneHost, NavigationShell, useHardwareKeyboard,
  useReservedRegions, useTronNitroTheme, useWindowGeometry,
} from "@nyc-tron/nitro-layouts";
import { appStore, useAppState, type AppState } from "./store";

const SECTIONS = [
  { key: "notes", label: "Notes" },
  { key: "tasks", label: "Tasks" },
  { key: "settings", label: "Settings" },
] as const;
const NOTES = [
  { id: "n1", title: "Ferry schedule" },
  { id: "n2", title: "Hinge-safe layout" },
  { id: "n3", title: "Keyboard map" },
];
const apple = Platform.OS === "ios";

function Button(props: { label: string; onPress: () => void; selected?: boolean }) {
  const theme = useTronNitroTheme();
  const press = useRef(props.onPress);
  press.current = props.onPress;
  const gestures = useMemo(() => {
    const recognizer = new TapGestureRecognizer();
    recognizer.onTap = () => press.current();
    return [recognizer];
  }, []);
  return (
    <AccessibleView
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilitySelected={props.selected}
      onAccessibilityActivate={() => press.current()}
      gestureRecognizers={gestures}
      layout={{ minHeight: 44, paddingHorizontal: 12, justifyContent: "center", marginTop: 8 }}
      style={{ cornerRadius: theme.shape.controlRadius, background: props.selected ? theme.colors.primary : theme.colors.surfaceSunken }}
    >
      <Text color={props.selected ? theme.colors.onPrimary : theme.colors.text}>{props.label}</Text>
    </AccessibleView>
  );
}

function Master() {
  const { noteId } = useAppState();
  const theme = useTronNitroTheme();
  return (
    <View layout={{ flex: 1, padding: 16, paddingTop: 56 }}>
      <Text fontSize={22} fontWeight="bold" color={theme.colors.text}>Notes</Text>
      {NOTES.map(note => (
        <Button key={note.id} label={note.title} selected={note.id === noteId}
          onPress={() => appStore.set({ noteId: note.id, masterOpen: false })} />
      ))}
    </View>
  );
}

function Detail(props: { posture: string; regions: string; shell: string }) {
  const s = useAppState();
  const theme = useTronNitroTheme();
  const { width, height } = useWindowGeometry();
  const note = NOTES.find(n => n.id === s.noteId)!;
  return (
    <View layout={{ flex: 1, padding: 16, paddingTop: 56 }}>
      <Text fontSize={22} fontWeight="bold" color={theme.colors.text}>{note.title}</Text>
      <Text color={theme.colors.textMuted} layout={{ marginTop: 8 }}>
        {`Window ${Math.round(width)}x${Math.round(height)} | shell ${props.shell} | posture ${props.posture} | regions ${props.regions}`}
      </Text>
      <Text color={theme.colors.textMuted}>{`Draft taps ${s.draftTaps} | last key command ${s.lastCommand}`}</Text>
      <Button label="Add to draft" onPress={() => appStore.set({ draftTaps: appStore.get().draftTaps + 1 })} />
      <Button label="Show notes" onPress={() => appStore.set({ masterOpen: true })} />
      <Button label={s.inspectorOpen ? "Close inspector" : "Open inspector"}
        onPress={() => appStore.set({ inspectorOpen: !appStore.get().inspectorOpen })} />
    </View>
  );
}

function Inspector() {
  const { noteId } = useAppState();
  const theme = useTronNitroTheme();
  return (
    <View layout={{ flex: 1, padding: 16, paddingTop: 56 }}>
      <Text fontSize={18} fontWeight="semibold" color={theme.colors.text}>Inspector</Text>
      <Text color={theme.colors.textMuted}>{`Selected ${noteId}`}</Text>
    </View>
  );
}

function Placeholder(props: { title: string }) {
  const theme = useTronNitroTheme();
  return (
    <View layout={{ flex: 1, padding: 24, paddingTop: 64 }}>
      <Text fontSize={22} fontWeight="bold" color={theme.colors.text}>{props.title}</Text>
    </View>
  );
}

// The app's own family policy: a reported fold makes this a verified
// foldable, and it stays one while folded (lastKnownFamily).
let lastKnownFoldable = false;

export function App() {
  const s: AppState = useAppState();
  const regions = useReservedRegions();
  if (regions.some(r => r.kind === "division")) lastKnownFoldable = true;
  const family: DeviceFamily = regions.some(r => r.kind === "division") ? "foldable" : lastKnownFoldable ? "unknown" : "phone";
  const shell = resolveNavigationShell({
    runtime: "native", platform: apple ? "ios" : "android", family,
    lastKnownFamily: lastKnownFoldable ? "foldable" : undefined,
  });
  const posture = foldPostureFromRegions(regions);
  const map = useMemo(() => createKeyboardMap([
    { id: "notes", label: "Notes", binding: "Mod+1" },
    { id: "tasks", label: "Tasks", binding: "Mod+2" },
    { id: "settings", label: "Settings", binding: "Mod+3" },
    { id: "inspector", label: "Toggle inspector", binding: "Mod+I" },
    { id: "dismiss", label: "Close pane", binding: "Escape" },
  ], apple), []);
  useHardwareKeyboard({
    map,
    onCommand: entry => {
      if (entry.id === "inspector") appStore.set({ inspectorOpen: !appStore.get().inspectorOpen, lastCommand: entry.id });
      else if (entry.id === "dismiss") appStore.set({ inspectorOpen: false, masterOpen: false, lastCommand: entry.id });
      else appStore.set({ section: entry.id as AppState["section"], lastCommand: entry.id });
    },
  });
  return (
    <NavigationShell
      shell={shell}
      items={SECTIONS}
      selectedKey={s.section}
      onSelect={key => appStore.set({ section: key as AppState["section"] })}
    >
      {s.section === "notes" ? (
        <AdaptivePaneHost
          master={<Master />}
          detail={<Detail posture={posture} shell={shell.kind}
            regions={regions.map(r => `${r.kind}${r.active ? "" : " (inactive)"} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`).join("; ") || "none"} />}
          inspector={<Inspector />}
          masterConfig={{ present: true, minWidth: 260, preferredWidth: 300 }}
          detailConfig={{ minWidth: 280 }}
          inspectorConfig={{ minWidth: 260, preferredWidth: 300 }}
          masterOpenOnCompact={s.masterOpen}
          inspectorOpen={s.inspectorOpen}
          onDismissMaster={() => appStore.set({ masterOpen: false })}
          onDismissInspector={() => appStore.set({ inspectorOpen: false })}
          regions={regions}
        />
      ) : (
        <Placeholder title={s.section === "tasks" ? "Tasks" : "Settings"} />
      )}
    </NavigationShell>
  );
}

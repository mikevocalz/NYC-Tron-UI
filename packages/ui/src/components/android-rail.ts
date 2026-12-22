import { Platform } from "react-native";

// Resolve the optional renderer only on Android. Web, iOS and clients
// without the module keep React icons, focus handling and custom styles.
export function androidRenderer() {
  if (Platform.OS !== "android") return null;
  try {
    const adapter = require("@nyc-tron/native-navigation/NativeNavigationRail");
    return adapter.materialRailAvailable ? adapter.NativeNavigationRail : null;
  } catch { return null; }
}

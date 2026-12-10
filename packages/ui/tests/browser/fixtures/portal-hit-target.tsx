import { createRoot } from 'react-dom/client';
import { Text, View } from 'react-native';
import { create } from 'zustand';
import { Button } from '../../../src/components/Button.tsx';
import { Portal, PortalHost, PortalProvider } from '../../../src/components/overlays/Portal.tsx';

const useCounts = create(() => ({ screen: 0, portal: 0 }));
function App() {
  const counts = useCounts();
  return (
    <PortalProvider>
      <View style={{ height: 300 }}>
        <Button title="Screen action" onPress={() => useCounts.setState({ screen: counts.screen + 1 })} />
        <Text testID="counts">{counts.screen},{counts.portal}</Text>
        <PortalHost testID="overlay-host" />
        <Portal>
          <View style={{ position: 'absolute', top: 140, left: 0, right: 0 }}>
            <Button title="Overlay action" onPress={() => useCounts.setState({ portal: counts.portal + 1 })} />
          </View>
        </Portal>
      </View>
    </PortalProvider>
  );
}
createRoot(document.getElementById('root')!).render(<App />);

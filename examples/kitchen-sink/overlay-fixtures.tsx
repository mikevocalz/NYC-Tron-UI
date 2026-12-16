import { useRef, type ComponentRef } from 'react';
import { Modal, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { Button } from '@nyc-tron/ui/components/Button';
import { Card } from '@nyc-tron/ui/components/Card';
import { TextField } from '@nyc-tron/ui/components/TextField';
import { AlertDialog } from '@nyc-tron/ui/components/overlays/AlertDialog';
import { Dialog, type DialogDismissReason } from '@nyc-tron/ui/components/overlays/Dialog';
import { Portal, PortalHost, PortalProvider } from '@nyc-tron/ui/components/overlays/Portal';
import { Sheet, type SheetController } from '@nyc-tron/ui/components/overlays/Sheet';

const classes = (className: string) => ({ className });
const confirmationHost = 'route-plan-confirmation';
const snapPoints = ['half', 'full'] as const;

type OverlayState = {
  sheetOpen: boolean;
  sheetFrame: { sequence: number; top: number; height: number } | null;
  requestedHeight: 'Half height' | 'Full height';
  departure: string;
  destination: string;
  accessNotes: string;
  planResult: string;
  dialogOpen: boolean;
  dialogResult: string;
  routeOpen: boolean;
  draft: string;
  confirmOpen: boolean;
  discardResult: string;
};

function createOverlayStore() {
  return createStore<OverlayState>(() => ({
    sheetOpen: false, sheetFrame: null, requestedHeight: 'Half height', departure: '', destination: '',
    accessNotes: '', planResult: 'No route added.', dialogOpen: false,
    dialogResult: 'Review is closed.', routeOpen: false, draft: '', confirmOpen: false,
    discardResult: 'No discard requested.',
  }));
}

const dismissLabels: Record<DialogDismissReason, string> = {
  action: 'Review closed with Close review.',
  escape: 'Review closed with Escape.',
  back: 'Review closed with Back.',
  backdrop: 'Review closed by tapping outside.',
};

export function OverlayFixtures() {
  const local = useRef<ReturnType<typeof createOverlayStore> | null>(null);
  if (!local.current) local.current = createOverlayStore();
  const store = local.current;
  const state = useStore(store);
  const controller = useRef<SheetController>(null);
  const sheetSurface = useRef<ComponentRef<typeof View>>(null);
  const { height: viewportHeight } = useWindowDimensions();
  const native = Platform.OS !== 'web';

  const measureSheet = () => {
    sheetSurface.current?.measureInWindow((_x, y, _width, height) => {
      if (!Number.isFinite(y) || !Number.isFinite(height) || height <= 0) return;
      store.setState(({ sheetFrame }) => ({
        sheetFrame: { sequence: (sheetFrame?.sequence ?? 0) + 1, top: Math.round(y), height: Math.round(height) },
      }));
    });
  };

  const requestHeight = (index: 0 | 1, present: boolean) => {
    const accepted = present ? controller.current?.present(index) : controller.current?.snapToIndex(index);
    if (accepted) store.setState({ requestedHeight: index === 0 ? 'Half height' : 'Full height' });
  };
  const addRoute = () => {
    const { departure, destination } = store.getState();
    if (!departure.trim() || !destination.trim()) {
      store.setState({ planResult: 'Enter both a starting point and a destination.' });
      return;
    }
    store.setState({ planResult: `Route added: ${departure.trim()} to ${destination.trim()}.` });
    controller.current?.dismiss();
  };
  const openDocumentRoute = () => store.setState({
    routeOpen: true, confirmOpen: false, discardResult: 'No discard requested.',
  });
  const closeDocumentRoute = () => store.setState({ routeOpen: false, confirmOpen: false });
  // The app owns the request. The active named host supplies the presentation tree.
  const requestDiscard = () => store.setState({
    confirmOpen: true, discardResult: 'Discard requested by the app.',
  });

  return <PortalProvider>
    <View testID="fixture-Overlays" {...classes('gap-4')}>
      <View {...classes('gap-1')}>
        <Text accessibilityRole="header" {...classes('text-2xl font-semibold text-text')}>Overlays</Text>
        <Text {...classes('text-base leading-6 text-text-muted')}>These examples use direct imports in both import modes.</Text>
      </View>
      <Card>
        <View {...classes('gap-3')}>
          <Text accessibilityRole="header" {...classes('text-lg font-semibold text-text')}>Sheet</Text>
          <Text {...classes('text-base leading-6 text-text-muted')}>Open at either height. Focus a field, then scroll to Add route while the keyboard is open.</Text>
          <View {...classes('flex-row flex-wrap gap-3')}>
            <Button title="Open route sheet at half height" testID="kitchen-sheet-open-half" onPress={() => requestHeight(0, true)} />
            <Button title="Open route sheet at full height" testID="kitchen-sheet-open-full" variant="secondary" onPress={() => requestHeight(1, true)} />
          </View>
          <Text testID="kitchen-sheet-result" accessibilityLiveRegion="polite" {...classes('text-base text-text')}>
            {state.sheetOpen ? 'Route sheet is open.' : 'Route sheet is closed.'} {state.planResult}
          </Text>
        </View>
      </Card>
      <Card>
        <View {...classes('gap-3')}>
          <Text accessibilityRole="header" {...classes('text-lg font-semibold text-text')}>Titleless Dialog</Text>
          <Text {...classes('text-base leading-6 text-text-muted')}>The dialog is named Route review for assistive technology. It has an explicit Close review button but no visible heading.</Text>
          <Button title="Open titleless review" testID="kitchen-dialog-open" onPress={() => store.setState({ dialogOpen: true, dialogResult: 'Review is open.' })} />
          <Text testID="kitchen-dialog-result" accessibilityLiveRegion="polite" {...classes('text-base text-text')}>{state.dialogResult}</Text>
        </View>
      </Card>
      <Card>
        <View {...classes('gap-3')}>
          <Text accessibilityRole="header" {...classes('text-lg font-semibold text-text')}>AlertDialog in a full-screen route</Text>
          <Text {...classes('text-base leading-6 text-text-muted')}>Open the editor and type a draft. Ask the app to discard it, cancel, and check that the draft stays in the editor.</Text>
          <Button title="Open full-screen route editor" testID="kitchen-alert-route-open" onPress={openDocumentRoute} />
        </View>
      </Card>
      <PortalHost name={confirmationHost} fill={false} testID="kitchen-alert-root-host" />
    </View>

    <Sheet ref={sheetSurface} controllerRef={controller} title="Plan a route" closeLabel="Close route sheet" snapLabel="Route sheet height"
      snapPoints={snapPoints} testID="kitchen-route-sheet" onOpenChange={sheetOpen => store.setState({ sheetOpen })}>
      <View {...classes('gap-4')}>
        {/* Keep diagnostics in the snap toolbar. On compact iOS sheets the
            keyboard can cover the second input while XCTest still sees it. */}
        <View {...classes('gap-1')}>
          <View {...classes('flex-row flex-wrap gap-2')}>
            <Button title="Half height" testID="kitchen-sheet-snap-half" size="sm" variant="secondary" onPress={() => requestHeight(0, false)} />
            <Button title="Full height" testID="kitchen-sheet-snap-full" size="sm" variant="secondary" onPress={() => requestHeight(1, false)} />
            {native && <Button title="Measure" accessibilityLabel="Measure sheet frame" testID="kitchen-sheet-measure" size="sm" variant="ghost" onPress={measureSheet} />}
          </View>
          <Text testID="kitchen-sheet-height-request" accessibilityLiveRegion="polite" {...classes('text-base text-text')}>
            Requested height: {state.requestedHeight}
          </Text>
          {native && <Text testID="kitchen-sheet-frame" {...classes('text-sm text-text-muted')}>
            {state.sheetFrame ? `Sheet frame ${state.sheetFrame.sequence}: ${state.sheetFrame.top},${state.sheetFrame.height}` : 'No sheet frame measured.'}
          </Text>}
        </View>
        <TextField id="overlays-departure" testID="kitchen-sheet-departure" label="Starting point"
          placeholder="Enter starting point" value={state.departure} onChangeText={departure => store.setState({ departure })} />
        <TextField id="overlays-destination" testID="kitchen-sheet-destination" label="Destination"
          placeholder="Enter destination" value={state.destination} onChangeText={destination => store.setState({ destination })} />
        {/* XCTest reports controls behind the keyboard as visible. Keep Add route
            beyond the entire display until the user scrolls the long form. */}
        {native && <View style={{ minHeight: viewportHeight * (Platform.OS === 'ios' ? 0.85 : 0.45) }} {...classes('gap-3')}>
          <Text accessibilityRole="header" {...classes('text-base font-semibold text-text')}>Prepare the visit</Text>
          <Text {...classes('text-base leading-6 text-text-muted')}>Check the entrance and opening hours before leaving. Note the closest accessible door, lifts and places to take a break.</Text>
          <Text {...classes('text-base leading-6 text-text-muted')}>If the main entrance is closed, record the alternative route and tell the group where to meet.</Text>
        </View>}
        <TextField id="overlays-access" testID="kitchen-sheet-notes" label="Access notes"
          placeholder="Add entrance or access details" value={state.accessNotes} onChangeText={accessNotes => store.setState({ accessNotes })} multiline />
        <Text testID="kitchen-sheet-plan-result" accessibilityLiveRegion="polite" {...classes('text-base text-text')}>{state.planResult}</Text>
        <View {...classes('gap-3')}>
          <Button title="Add route" testID="kitchen-sheet-save" onPress={addRoute} />
          <Button title="Dismiss with controller" testID="kitchen-sheet-dismiss" variant="ghost" onPress={() => controller.current?.dismiss()} />
        </View>
      </View>
    </Sheet>

    <Dialog open={state.dialogOpen} onOpenChange={dialogOpen => store.setState({ dialogOpen })}
      accessibilityLabel="Route review" showCloseButton closeButtonLabel="Close review" testID="kitchen-titleless-dialog"
      onDismiss={reason => store.setState({ dialogResult: dismissLabels[reason] })}>
      <Text {...classes('text-base leading-6 text-text')}>{state.planResult}</Text>
    </Dialog>

    <Portal host={confirmationHost}>
      <AlertDialog title="Discard the route plan?" description="Discarding removes your unsaved draft from this editor."
        tone="danger" confirmLabel="Discard route plan" cancelLabel="Keep editing"
        testID="kitchen-route-alert" open={state.confirmOpen}
        onOpenChange={confirmOpen => store.setState({ confirmOpen })}
        onCancel={() => store.setState({ discardResult: 'Discard canceled. The route draft was kept.' })}
        onConfirm={() => store.setState({ discardResult: 'The route draft was discarded.', draft: '' })} />
    </Portal>

    <Modal visible={state.routeOpen} presentationStyle="fullScreen" onRequestClose={closeDocumentRoute}>
      <SafeAreaProvider>
        <SafeAreaView testID="kitchen-alert-route" {...classes('flex-1 bg-surface')}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
            <View {...classes('gap-4')}>
              <Text accessibilityRole="header" {...classes('text-2xl font-semibold text-text')}>Route editor</Text>
              <TextField id="overlays-route-draft" testID="kitchen-alert-route-draft" label="Route draft"
                placeholder="Enter a draft before requesting discard" value={state.draft} onChangeText={draft => store.setState({ draft })} />
              <Button title="Ask the app to discard this draft" testID="kitchen-alert-request" variant="danger"
                disabled={!state.draft.trim()} onPress={requestDiscard} />
              <Text testID="kitchen-alert-result" accessibilityLiveRegion="polite" {...classes('text-base text-text')}>{state.discardResult}</Text>
              <Button title="Close route editor" testID="kitchen-alert-route-close" variant="secondary" onPress={closeDocumentRoute} />
            </View>
          </ScrollView>
          <PortalHost name={confirmationHost} fill={false} testID="kitchen-alert-route-host" />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  </PortalProvider>;
}

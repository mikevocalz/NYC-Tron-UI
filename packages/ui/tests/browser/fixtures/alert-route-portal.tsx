import {createContext,use} from "react";
import {createRoot} from "react-dom/client";
import {Modal,Text,View} from "react-native";
import {useStore} from "zustand";
import {createStore} from "zustand/vanilla";
import {Button} from "../../../src/components/Button.tsx";
import {AlertDialog} from "../../../src/components/overlays/AlertDialog.web.tsx";
import {Portal,PortalHost,PortalProvider} from "../../../src/components/overlays/Portal.tsx";

const confirmations="confirmations";
const Presenter=createContext<"root"|"route">("root");
const store=createStore(()=>({routeOpen:false,confirmOpen:false,cancelCount:0,confirmCount:0}));
const requestDelete=()=>store.setState({confirmOpen:true});
const closeRoute=()=>store.setState({routeOpen:false,confirmOpen:false});

function RootConfirmation(){
  const open=useStore(store,state=>state.confirmOpen);
  const presenter=use(Presenter);
  return (
    <AlertDialog open={open} onOpenChange={confirmOpen=>store.setState({confirmOpen})}
      title="Delete this draft?" tone="danger" confirmLabel="Delete draft"
      description={presenter==="route"?"The document route owns this confirmation.":"The root owns this confirmation."}
      onCancel={()=>store.setState(state=>({cancelCount:state.cancelCount+1}))}
      onConfirm={()=>store.setState(state=>({confirmCount:state.confirmCount+1}))}/>
  );
}

function App(){
  const state=useStore(store);
  return (
    <PortalProvider>
      <View {...{className:"flex-1 bg-surface-raised text-text"}}>
        <Button title="Open document route" onPress={()=>store.setState({routeOpen:true})}/>
        <Button title="Request delete from root" onPress={requestDelete}/>
        <Text testID="cancel-count">{state.cancelCount}</Text>
        <Text testID="confirm-count">{state.confirmCount}</Text>
        <Portal host={confirmations}><RootConfirmation/></Portal>
        <PortalHost name={confirmations} fill={false} testID="root-confirmation-host"/>
      </View>
      <Modal visible={state.routeOpen} presentationStyle="fullScreen" onRequestClose={closeRoute}>
        <Presenter value="route">
          <View {...{className:"flex-1 bg-surface-raised text-text"}}>
            <Text>Document route</Text>
            <Button title="Request delete from route" onPress={requestDelete}/>
            <Button title="Close document route" onPress={closeRoute}/>
            <PortalHost name={confirmations} fill={false} testID="route-confirmation-host"/>
          </View>
        </Presenter>
      </Modal>
    </PortalProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App/>);

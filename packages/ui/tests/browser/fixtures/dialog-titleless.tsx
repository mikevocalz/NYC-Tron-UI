import {createRoot} from "react-dom/client";
import {Modal,Text,View} from "react-native";
import {Button} from "../../../src/components/Button.tsx";
import {AlertDialog} from "../../../src/components/overlays/AlertDialog.web.tsx";
import {AnchoredPopover} from "../../../src/components/overlays/AnchoredPopover.tsx";
import {Dialog} from "../../../src/components/overlays/Dialog.web.tsx";
import {useStore} from "zustand";
import {createStore} from "zustand/vanilla";

const store=createStore(()=>({open:false,busy:false,title:false,reason:"",route:false,confirmOpen:false,cancelCount:0,legacyOpen:false,parentOpen:false,childOpen:false,popoverOpen:false,menuOpen:false}));

function App(){
  const state=useStore(store);
  return (
    <View {...{className:"flex-1 bg-surface-base text-text"}}>
      <Button title="Open titleless" onPress={()=>store.setState(()=>({open:true,busy:false,title:false,reason:""}))}/>
      <Button title="Open labeled heading" onPress={()=>store.setState(()=>({open:true,busy:false,title:true,reason:""}))}/>
      <Button title="Open busy" onPress={()=>store.setState(()=>({open:true,busy:true,title:false,reason:""}))}/>
      <Button title="Load and open legacy title" onPress={()=>store.setState({legacyOpen:true})}/>
      <Dialog open={state.legacyOpen} title={state.legacyOpen?"Loaded settings":""}
        onOpenChange={legacyOpen=>store.setState({legacyOpen})} showCloseButton/>
      <Button title="Open parent panel" onPress={()=>store.setState({parentOpen:true})}/>
      <Dialog open={state.parentOpen} title="Parent panel" onOpenChange={parentOpen=>store.setState({parentOpen})}
        showCloseButton closeButtonLabel="Close parent">
        <Button title="Open child panel" onPress={()=>store.setState({childOpen:true})}/>
        <Dialog open={state.childOpen} title="Child panel" onOpenChange={childOpen=>store.setState({childOpen})}
          showCloseButton closeButtonLabel="Close child">
          <Button title="Child action"/>
        </Dialog>
      </Dialog>
      <Button title="Open document" onPress={()=>store.setState({menuOpen:true})}/>
      <Dialog open={state.menuOpen} title="Document" onOpenChange={menuOpen=>store.setState({menuOpen})}>
        <Button title="Open options" onPress={()=>store.setState({popoverOpen:true})}/>
        <AnchoredPopover open={state.popoverOpen} onOpenChange={popoverOpen=>store.setState({popoverOpen})}
          anchor={{x:80,y:80,width:120,height:44}} usableRegions={[{x:0,y:0,width:400,height:600}]}
          accessibilityLabel="Document options">
          <Button title="Copy link"/>
          <Button title="Share document"/>
        </AnchoredPopover>
      </Dialog>
      <Button title="Open modal route" onPress={()=>store.setState({route:true})}/>
      <Text testID="dismiss-reason">{state.reason}</Text>
      <Dialog open={state.open} title={state.title?"Visible title":undefined}
        accessibilityLabel="Document settings" description="Update the document's metadata."
        showCloseButton closeButtonLabel="Close settings" busy={state.busy}
        onOpenChange={open=>store.setState(value=>({...value,open}))}
        onDismiss={reason=>store.setState(value=>({...value,reason}))}>
        <Button title="Reset settings"/>
      </Dialog>
      <Modal visible={state.route} presentationStyle="fullScreen" onRequestClose={()=>store.setState({route:false})}>
        <View>
          <Text>Document route</Text>
          <Button title="Request delete" onPress={()=>store.setState({confirmOpen:true})}/>
        </View>
      </Modal>
      <AlertDialog open={state.confirmOpen} onOpenChange={confirmOpen=>store.setState({confirmOpen})}
        title="Delete this draft?" tone="danger" confirmLabel="Delete draft"
        onConfirm={()=>store.setState({route:false})}
        onCancel={()=>store.setState(value=>({cancelCount:value.cancelCount+1}))}/>
      <Text testID="cancel-count">{state.cancelCount}</Text>
    </View>
  );
}

const theme=new URLSearchParams(location.search).get("theme")??"light";
document.documentElement.dataset.theme=theme;
document.documentElement.classList.toggle("dark",theme==="dark");
createRoot(document.getElementById("root")!).render(<App/>);

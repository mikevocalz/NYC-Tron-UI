import{r as n}from"./bundle-EYzwM-Fo.js";import"./iframe-CFc8SJar.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-BkH7VE7T.js";import"./index-B4ReOGaB.js";import"./index-BCwakrsw.js";const c={id:"tron-ui-dialog",title:"UI/Dialog",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>n("@nyc-tron/ui","Dialog",t),parameters:{docs:{description:{component:"Dialog is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { Text } from "react-native";
import { create } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import { Dialog } from "@nyc-tron/ui/components/overlays/Dialog";

const useReview = create<{ open: boolean; setOpen: (open: boolean) => void }>(set => ({
  open: false,
  setOpen: open => set({open}),
}));

export default function Example() {
  const open = useReview(state => state.open);
  const setOpen = useReview(state => state.setOpen);
  return <>
    <Button title="Review export settings" onPress={() => setOpen(true)} />
    <Dialog open={open} onOpenChange={setOpen} accessibilityLabel="Export settings"
      showCloseButton closeButtonLabel="Close export settings">
      <Text>Exports include visible layers only.</Text>
    </Dialog>
  </>;
}
`,language:"tsx"}}}},e={},l=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,l as __namedExportsOrder,c as default};

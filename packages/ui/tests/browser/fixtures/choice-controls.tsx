import { createRoot } from "react-dom/client";
import { Text, View } from "react-native";
import { create } from "zustand";
import { Checkbox, type CheckedState } from "@nyc-tron/ui/components/forms/Checkbox";
import { Radio, RadioGroup } from "@nyc-tron/ui/components/forms/Radio";
import { Switch } from "@nyc-tron/ui/components/forms/Switch";

const useForm=create(()=>({notifications:false,selected:"indeterminate" as CheckedState,delivery:"standard",switchRequests:0,checkboxRequests:0}));

function App(){
  const state=useForm();
  return (
    <View style={{padding:20,gap:20,maxWidth:420}}>
      <View testID="switch-zone" style={{alignSelf:"flex-start"}}>
        <Switch accessibilityLabel="Delivery notifications" value={state.notifications}
          onValueChange={notifications=>useForm.setState(s=>({notifications,switchRequests:s.switchRequests+1}))}/>
      </View>
      <Text testID="switch-requests">{state.switchRequests}</Text>
      <View testID="checkbox-zone" style={{alignSelf:"flex-start"}}>
        <Checkbox accessibilityLabel="All delivery updates" checked={state.selected}
          onCheckedChange={selected=>useForm.setState(s=>({selected,checkboxRequests:s.checkboxRequests+1}))}/>
      </View>
      <Text testID="checkbox-requests">{state.checkboxRequests}</Text>
      <View testID="disabled-checkbox-zone" style={{alignSelf:"flex-start"}}>
        <Checkbox accessibilityLabel="Unavailable updates" checked={false} disabled
          onCheckedChange={()=>useForm.setState(s=>({checkboxRequests:s.checkboxRequests+1}))}/>
      </View>
      <RadioGroup label="Delivery speed" accessibilityLabel="Choose delivery speed" value={state.delivery}
        onValueChange={delivery=>useForm.setState({delivery})}>
        <Radio value="standard" label="Standard"/>
        <Radio value="unavailable" label="Unavailable" disabled/>
        <Radio value="express" label="Express" description="Arrives in one business day"/>
      </RadioGroup>
      <RadioGroup label="Collection point" value="" onValueChange={()=>{}}>
        <Radio value="counter" label="Front counter"/>
      </RadioGroup>
      <Text nativeID="dropoff-heading">Choose a safe place</Text>
      <RadioGroup label="Drop-off" accessibilityLabel="Pick a drop-off option" aria-labelledby="dropoff-heading"
        value="" onValueChange={()=>{}}>
        <Radio value="reception" label="Reception"/>
      </RadioGroup>
      <RadioGroup label="Delivery access" aria-label="Decide delivery access" value="" onValueChange={()=>{}}>
        <Radio value="side" label="Side door"/>
      </RadioGroup>
    </View>
  );
}

createRoot(document.getElementById("root")!).render(<App/>);

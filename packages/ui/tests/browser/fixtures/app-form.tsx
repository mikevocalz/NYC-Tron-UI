import {createRoot} from "react-dom/client";
import {Text,View} from "react-native";
import {Button} from "@nyc-tron/ui/components/Button";
import {useAppForm} from "@nyc-tron/ui/components/forms/app-form";
import {create} from "zustand";

const useSpy=create<{count:number;receipt:string}>(()=>({count:0,receipt:"Nothing saved"}));
let resolveSubmit:(()=>void)|undefined;
function Fixture(){
  const count=useSpy(s=>s.count),receipt=useSpy(s=>s.receipt);
  const form=useAppForm({
    defaultValues:{profile:{name:"",notes:""},notify:false,remind:false,plan:"basic"},
    onSubmit:async({value})=>{
      useSpy.setState(s=>({count:s.count+1}));
      await new Promise<void>(resolve=>{resolveSubmit=resolve;});
      useSpy.setState({receipt:`Saved ${value.profile.name}: ${value.notify ? "notifications on" : "notifications off"}, ${value.remind ? "reminders on" : "reminders off"}, ${value.plan}, ${value.profile.notes}`});
    },
  });
  return <View style={{width:400}}>
    <form.AppField name="profile.name" validators={{onBlur:({value})=>value.trim()?undefined:"Name is required."}}>
      {field=><field.TextField id="profile-name" label="Profile name"/>}
    </form.AppField>
    <form.AppField name="notify">
      {field=><field.Checkbox label="Send notifications"/>}
    </form.AppField>
    <form.AppField name="remind">
      {field=><field.Switch label="Email reminders"/>}
    </form.AppField>
    <form.AppField name="plan">
      {field=><field.Select label="Plan" options={[{value:"basic",label:"Basic"},{value:"plus",label:"Plus"}]}/>}
    </form.AppField>
    <form.AppField name="profile.notes">
      {field=><field.Textarea label="Notes"/>}
    </form.AppField>
    <form.AppForm><form.SubmitButton title="Save profile"/></form.AppForm>
    <Button title="Complete fixture submit" onPress={()=>resolveSubmit?.()}/>
    <Text testID="submit-count">{count}</Text>
    <Text testID="submit-receipt">{receipt}</Text>
  </View>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);

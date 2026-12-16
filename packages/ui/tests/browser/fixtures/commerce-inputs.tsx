import {useState} from "react";
import {createRoot} from "react-dom/client";
import {Text, View} from "react-native";
import {CurrencyInput, decimalCurrencyCodec} from "@nyc-tron/ui/components/forms/CurrencyInput";
import {OTPInput} from "@nyc-tron/ui/components/forms/OTPInput";
import {Avatar} from "@nyc-tron/ui/components/content/Avatar";

const codec=decimalCurrencyCodec({fractionDigits:2,decimalSeparator:","});
function Fixture(){
  const [amount,setAmount]=useState<string|null>("12345");
  const [valid,setValid]=useState(true);
  const [otp,setOtp]=useState("");
  return <View {...{className:"w-full max-w-md gap-4 bg-surface p-4"}}>
    <CurrencyInput id="amount" label="Amount in EUR" value={amount} codec={codec}
      invalidAmountText="Enter at most two decimal places" onValueChange={setAmount}
      onDraftValidityChange={setValid} />
    <Text testID="value">{amount??"empty"}</Text>
    <Text testID="valid">{String(valid)}</Text>
    <OTPInput id="otp" label="Security code" helperText="Use all six digits" value={otp} onValueChange={setOtp}/>
    <Avatar name="Ada Lovelace" imageUri="/not-a-profile-image" testID="avatar"/>
    <Avatar name="Katherine Johnson" decorative testID="decorative-avatar"/>
  </View>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);

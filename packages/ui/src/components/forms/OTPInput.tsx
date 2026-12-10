import { Platform } from "react-native";
import { TextField, type TextFieldProps } from "../TextField.tsx";
import { joinClasses } from "../styles.ts";
import { normalizeOtpCode } from "./otp-input-model.ts";

export interface OTPInputProps extends Omit<TextFieldProps, "value" | "defaultValue" | "onChangeText" | "onChange" | "autoComplete" | "textContentType" | "keyboardType" | "inputMode" | "maxLength" | "multiline" | "secureTextEntry"> {
  /** Controlled code. Leading zeroes are significant. */
  value: string;
  onValueChange: (value: string) => void;
  /** Number of ASCII digits after normalization, between 1 and 12. */
  length?: number;
}

/** A one-time-code field with one genuine input for focus, paste and OS autofill. */
export function OTPInput({value,onValueChange,length=6,inputClassName,...props}: OTPInputProps) {
  const code=normalizeOtpCode(value,length);
  return <TextField
    {...props}
    value={code}
    inputMode="numeric"
    keyboardType="number-pad"
    autoComplete={Platform.OS==="android"?"sms-otp":"one-time-code"}
    {...(Platform.OS==="ios"?{textContentType:"oneTimeCode" as const}:{})}
    autoCapitalize="none"
    autoCorrect={false}
    spellCheck={false}
    inputClassName={joinClasses("tracking-widest",inputClassName)}
    // Do not set native maxLength: it would truncate a formatted paste before normalization.
    onChangeText={text=>{
      const next=normalizeOtpCode(text,length);
      if(next!==code)onValueChange(next);
    }}
  />;
}

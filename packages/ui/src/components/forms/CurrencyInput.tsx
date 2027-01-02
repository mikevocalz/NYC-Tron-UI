import { useState } from "react";
import { TextField, type TextFieldProps } from "../TextField.tsx";
import { isCurrencyMinorUnits, type CurrencyInputCodec, type CurrencyMinorUnits } from "./currency-input-model.ts";

export { decimalCurrencyCodec, type DecimalCurrencyCodecOptions, type CurrencyInputCodec, type CurrencyMinorUnits } from "./currency-input-model.ts";

export interface CurrencyInputProps extends Omit<TextFieldProps, "value" | "defaultValue" | "onChangeText" | "onChange" | "keyboardType" | "inputMode"> {
  value: CurrencyMinorUnits | null;
  onValueChange: (value: CurrencyMinorUnits | null) => void;
  codec: CurrencyInputCodec;
  /** Localized error for an invalid or over-precision draft. */
  invalidAmountText: string;
  /** Lets an app-owned form keep submit state in sync while a draft is focused. */
  onDraftValidityChange?: (valid: boolean) => void;
}

/**
 * A single semantic text field. Valid edits publish exact minor units immediately;
 * formatting is deferred until blur so it never fights the cursor.
 * An invalid draft preserves the last valid amount; use the validity callback to gate submission.
 */
export function CurrencyInput({
  value, onValueChange, codec, invalidAmountText, onDraftValidityChange, error, errorText, onBlur, ...props
}: CurrencyInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const parseDraft = (text: string) => {
    const parsed = codec.parse(text);
    return parsed != null && !isCurrencyMinorUnits(parsed) ? undefined : parsed;
  };
  return <TextField
    {...props}
    value={draft ?? codec.format(value)}
    error={error ?? errorText ?? (invalid ? invalidAmountText : undefined)}
    inputMode="decimal"
    keyboardType="decimal-pad"
    onChangeText={text => {
      setDraft(text);
      const parsed = parseDraft(text);
      const valid = parsed !== undefined;
      onDraftValidityChange?.(valid);
      if (valid) {
        setInvalid(false);
        if (parsed !== value) onValueChange(parsed);
      }
    }}
    onBlur={event => {
      if (draft !== null) {
        const parsed = parseDraft(draft);
        const valid = parsed !== undefined;
        setInvalid(!valid);
        onDraftValidityChange?.(valid);
        if (valid) setDraft(null);
      }
      onBlur?.(event);
    }}
  />;
}

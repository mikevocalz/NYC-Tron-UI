/** Canonical signed base-10 integer string, with no leading zeroes or -0. */
export type CurrencyMinorUnits = string;

export interface DecimalCurrencyCodecOptions {
  fractionDigits: number;
  /** An ungrouped decimal separator supplied by the app, usually "." or ",". */
  decimalSeparator?: string;
}

export interface CurrencyInputCodec {
  /** Format minor units for editing; currency symbols/grouping may be managed by a custom codec. */
  format: (value: CurrencyMinorUnits | null) => string;
  /** Null clears the amount; undefined rejects the draft. */
  parse: (draft: string) => CurrencyMinorUnits | null | undefined;
}

export function isCurrencyMinorUnits(value: string): boolean {
  return /^(?:0|-?[1-9][0-9]*)$/.test(value);
}

/** Exact string conversion with no floating-point arithmetic, grouping or rounding. */
export function decimalCurrencyCodec({
  fractionDigits, decimalSeparator = ".",
}: DecimalCurrencyCodecOptions): CurrencyInputCodec {
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 20) {
    throw new RangeError("fractionDigits must be an integer from 0 to 20");
  }
  if ([...decimalSeparator].length !== 1 || /[0-9\s+-]/u.test(decimalSeparator)) {
    throw new RangeError("decimalSeparator must be one character, not a digit, sign or space");
  }
  return {
    format(value) {
      if (value == null) return "";
      if (!isCurrencyMinorUnits(value)) throw new RangeError("Expected canonical minor units");
      if (!fractionDigits) return value;
      const sign = value.startsWith("-") ? "-" : "";
      const digits = (sign ? value.slice(1) : value).padStart(fractionDigits + 1, "0");
      return sign + digits.slice(0, -fractionDigits) + decimalSeparator + digits.slice(-fractionDigits);
    },
    parse(draft) {
      const input = draft.trim();
      if (!input) return null;
      const negative = input.startsWith("-");
      const parts = (negative ? input.slice(1) : input).split(decimalSeparator);
      const [major, minor = ""] = parts;
      if (parts.length > (fractionDigits > 0 ? 2 : 1) ||
          !/^[0-9]*$/.test(major) || !/^[0-9]*$/.test(minor) ||
          (!major && !minor) || minor.length > fractionDigits) return undefined;
      const digits = (major + minor.padEnd(fractionDigits, "0")).replace(/^0+(?=[0-9])/, "");
      return negative && digits !== "0" ? "-" + digits : digits;
    },
  };
}

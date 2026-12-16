import { createOptionPicker } from "./OptionPicker.shared.tsx";
import { RadioGroup, RadioGroupItem } from "./Radio.web.tsx";

export type { OptionPickerProps, PickerOption } from "./OptionPicker.shared.tsx";
export const OptionPicker = createOptionPicker({ Group: RadioGroup, Item: RadioGroupItem });

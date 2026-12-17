import {useRef} from 'react'
import {View, type ViewProps, type ViewRef} from 'nitro-ui-renderer'
import {
  DesktopMenu, useDesktopInteraction,
  type DesktopInteractionOptions, type MenuItem,
} from 'nitro-ui-desktop'

// Keep native prop types, including control sizes, selected indices and accessibility labels.
export {
  Button, Checkbox, ColorWell, ComboBox, DatePicker, PopUpButton as Select,
  ProgressIndicator, RadioGroup, SearchField, SegmentedControl, Slider, Stepper, Switch,
  type ButtonProps, type CheckboxProps, type ColorWellProps, type ComboBoxProps, type DatePickerProps,
  type PopUpButtonProps as SelectProps, type ProgressIndicatorProps, type RadioGroupProps,
  type SearchFieldProps, type SegmentedControlProps, type SliderProps, type StepperProps,
  type SwitchProps, type DragDropPayload, type DropEvent,
} from 'nitro-ui-desktop'
export {TextInput as TextField, type TextInputProps as TextFieldProps} from 'nitro-ui-renderer'
export {SourceList as Sidebar} from './macos.tsx'

export type DragDropViewProps = ViewProps & {
  interaction: DesktopInteractionOptions
  contextMenu?: readonly MenuItem[]
}

/**
 * One attachment owns drop, hover, tooltip and focus handlers. Native drag sources
 * offer copies. The app must still validate each received file before importing.
 * onDragEnd(false) includes cancellation. Leave a clear hit area around interactive
 * children for the native drag recognizer.
 */
export function DragDropView({interaction, contextMenu, ...view}: DragDropViewProps) {
  const ref = useRef<ViewRef | null>(null)
  useDesktopInteraction(ref, {
    ...interaction,
    acceptsDrop: interaction.acceptsDrop ?? Boolean(interaction.onDrop),
    onSecondaryClick: contextMenu?.length ? event => {
      const target = ref.current
      if (target) DesktopMenu.showContextMenu(contextMenu, {view:target, x:event.x, y:event.y})
    } : interaction.onSecondaryClick,
  })
  return <View {...view} ref={ref}/>
}

export type TooltipProps = ViewProps & {label:string, disabled?:boolean}
export function Tooltip({label,disabled,...view}:TooltipProps) {
  return <DragDropView {...view} interaction={{tooltip:disabled ? undefined : label}}/>
}

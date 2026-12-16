export interface ArcKnobProps {
  label: string;
  value: number;
  minimum: number;
  maximum: number;
  step: number;
  size?: number;
  enabled?: boolean;
  /** Native drawing only; the browser build paints with the app's semantic tokens. */
  accentColor?: string;
  /** Native drawing only; the browser build paints with the app's semantic tokens. */
  textColor?: string;
  onPreview?: (value: number) => void;
  /** One native commit per completed gesture; the engine owns persisted state. */
  onCommit: (value: number) => void | Promise<unknown>;
  onError?: (error: unknown) => void;
}

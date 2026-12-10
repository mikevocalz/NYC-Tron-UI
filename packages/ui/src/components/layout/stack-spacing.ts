// The layout spacing keys from NYC-Tron #80. Keep this scale shared with
// Stack and Row when those primitives land; keys are multiples of four.
const steps = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 3.5, 4] as const;

export type StackSpace = (typeof steps)[number];

export function resolveStackSpace(step: StackSpace | undefined): number | undefined {
  return step !== undefined && steps.includes(step) ? step * 4 : undefined;
}

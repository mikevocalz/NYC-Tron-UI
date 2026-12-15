/**
 * How assistive technology presents an {@linkcode AccessibleView}.
 * - `none`: no semantics of its own; children are read normally.
 * - `region`: a labelled group (a pane); children are read normally.
 * - `button`, `tab`: one element read as its label, activated by the screen reader.
 * - `header`: one element read as a heading.
 */
export type AccessibilityRole = 'none' | 'region' | 'button' | 'tab' | 'header'

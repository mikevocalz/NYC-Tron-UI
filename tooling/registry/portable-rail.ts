import type { ElementType } from "react";

// Registry installs use the portable rail, including Android. The package
// version can additionally resolve the linked native Material 3 renderer.
export function androidRenderer(): ElementType | null {
  return null;
}

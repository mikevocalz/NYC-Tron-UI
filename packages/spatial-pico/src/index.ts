// Web / default entry. No native import: in a browser the PICO providers
// report "not-this-platform" and the app stays on its inline UI. PICO's Web
// App Runtime is covered by the WebXR / WebSpatial providers, not this one.
import { createPicoProviders as createProviders, type PicoImmersiveHost, type PicoSpatialProviders } from "./provider.ts";

export interface CreatePicoSpatialProvidersOptions {
  /** The app's Viro route for PICO OS 5 / OpenXR immersive sessions. */
  readonly immersiveHost?: PicoImmersiveHost;
}

export function createPicoSpatialProviders(options: CreatePicoSpatialProvidersOptions = {}): PicoSpatialProviders {
  return createProviders({ native: null, entry: "web", immersiveHost: options.immersiveHost });
}

/** False on the web entry: no NYCTronSpatialPico module exists there. */
export function isPicoNativeModuleLinked(): boolean {
  return false;
}

export * from "./shared.ts";

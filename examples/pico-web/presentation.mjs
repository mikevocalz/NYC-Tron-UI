// Called by a web consumer after hydration. Passing the official SDK runtime
// module keeps it out of React Native, the UI catalog, and the server bundle.
export async function resolvePicoWebPresentation({ webSpatial, xr, isSecureContext } = {}) {
  // The SDK distinguishes the PICO Web App Runtime from browsers and test shells.
  // Treat this report as availability only: creating a scene can still fail.
  try {
    if (webSpatial?.getRuntime()?.type === "picoos" &&
        webSpatial.supports("WindowScene") === true) {
      return "webspatial-window";
    }
  } catch {
    // A missing or incompatible optional runtime must leave the 2D page usable.
  }

  // The web view may offer Viro's existing WebXR route only if the browser
  // reports an immersive session. The user still chooses when to enter it.
  if (isSecureContext === true && typeof xr?.isSessionSupported === "function") {
    for (const mode of ["immersive-ar", "immersive-vr"]) {
      try {
        if (await xr.isSessionSupported(mode) === true) {
          return mode;
        }
      } catch {
        // Permission policies and browser implementations can reject a probe.
      }
    }
  }

  return "inline";
}

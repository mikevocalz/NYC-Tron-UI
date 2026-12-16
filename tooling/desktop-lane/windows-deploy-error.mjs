import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// VS 18.13 on windows-2025-vs2026 can fail in telemetry before it reads
// the recipe. Do not retry build errors, dependency errors or app failures.
export function isDeployerTelemetryFailure(log) {
  return [
    "ERROR: FileLoadException: Could not load file or assembly 'System.Text.Json, Version=9.0.0.0,",
    "0x80131040",
    "Microsoft.VisualStudio.Telemetry.Common.InformationProviders.DeveloperDevice.DeveloperDeviceInformationProviderBase.GetErrorList()",
    "Microsoft.VisualStudio.Deployment.Deployer.Deploy()",
    "DeployRecipeFailure:",
    "NYCTronWindowsExample.Package.build.appxrecipe - exit error code 100",
  ].every(marker => log.includes(marker));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!isDeployerTelemetryFailure(readFileSync(process.argv[2], 'utf8'))) process.exitCode = 1;
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isDeployerTelemetryFailure } from '../desktop-lane/windows-deploy-error.mjs';

const error = [
  "ERROR: FileLoadException: Could not load file or assembly 'System.Text.Json, Version=9.0.0.0, Culture=neutral' (Exception from HRESULT: 0x80131040)",
  "   at Microsoft.VisualStudio.Telemetry.Common.InformationProviders.DeveloperDevice.DeveloperDeviceInformationProviderBase.GetErrorList()",
  "   at Microsoft.VisualStudio.Deployment.Deployer.Deploy()",
  "Command failed with error DeployRecipeFailure: Deploying D:/build/NYCTronWindowsExample.Package.build.appxrecipe - exit error code 100",
].join('\r\n');

test('only VS Deployer telemetry binding failure qualifies for MSIX registration', () => {
  assert.equal(isDeployerTelemetryFailure(error), true);
  for (const marker of ['Version=9.0.0.0', '0x80131040', 'GetErrorList', 'Deployer.Deploy', 'DeployRecipeFailure', 'NYCTronWindowsExample', 'code 100']) {
    assert.equal(isDeployerTelemetryFailure(error.replace(marker, 'other')), false, marker);
  }
});

test('both Windows consumers and install paths still require package identity after deployment', () => {
  for (const [file, count] of [['winui-fabric', 2], ['install-paths', 1]]) {
    const source = readFileSync(new URL('../../.github/workflows/' + file + '.yml', import.meta.url), 'utf8');
    assert.equal(source.match(/deploy-windows\.ps1.*\r?\n +if \(\$LASTEXITCODE -ne 0\).*\r?\n +\$package = Get-AppxPackage -Name NYCTronWindowsExample/g)?.length, count);
  }
});

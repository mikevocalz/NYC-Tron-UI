param([Parameter(Mandatory)][string]$SdkVersion, [Parameter(Mandatory)][string]$LogPath)
$ErrorActionPreference = 'Stop'
npx react-native run-windows --release --arch x64 --no-launch --no-packager --no-autolink --logging --msbuildprops "WindowsTargetPlatformVersion=$SdkVersion,UseExperimentalNuget=true,RunAutolinkCheck=false" *>&1 | Tee-Object -FilePath $LogPath
$deployCode = $LASTEXITCODE
if ($deployCode -eq 0) { return }
node "$PSScriptRoot\windows-deploy-error.mjs" $LogPath
if ($LASTEXITCODE -ne 0) { throw "run-windows failed ($deployCode). See $LogPath" }

# Developer Mode is already enabled by RNW. The recipe's bin directory
# does not contain the complete layout, so unpack this build's x64 MSIX.
Write-Warning 'VS telemetry failed. Registering the built MSIX layout with AppX.'
$packages = @(Get-ChildItem 'windows\NYCTronWindowsExample.Package\AppPackages\*_x64_Test\NYCTronWindowsExample.Package_*_x64.msix' -File)
if ($packages.Count -ne 1) { throw 'Expected one x64 consumer MSIX' }
$msix = $packages[0]
$layout = Join-Path $env:RUNNER_TEMP 'tron-msix-layout'
$makeAppx = Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) "Windows Kits\10\bin\$SdkVersion\x64\makeappx.exe"
& $makeAppx unpack /p $msix.FullName /d $layout /no
if ($LASTEXITCODE -ne 0) { throw 'Cannot unpack x64 consumer' }
$manifest = Join-Path $layout 'AppxManifest.xml'
[xml]$xml = Get-Content -LiteralPath $manifest -Raw
$identity = $xml.Package.Identity
$app = $xml.Package.Applications.Application
if ($identity.Name -ne 'NYCTronWindowsExample' -or $identity.ProcessorArchitecture -ne 'x64' -or
    $app.Id -ne 'App' -or $app.Executable -ne 'NYCTronWindowsExample\NYCTronWindowsExample.exe' -or
    !(Test-Path -LiteralPath (Join-Path $layout $app.Executable) -PathType Leaf)) {
  throw 'Unexpected consumer layout'
}
foreach ($dep in $xml.Package.Dependencies.PackageDependency) {
  $installed = Get-AppxPackage -Name $dep.Name | Where-Object {
    $_.Architecture -in 'X64','Neutral' -and [version]$_.Version -ge [version]$dep.MinVersion
  }
  if ($installed) { continue }
  $file = switch ($dep.Name) {
    'Microsoft.VCLibs.140.00' { 'Microsoft.VCLibs.x64.14.00.appx' }
    'Microsoft.VCLibs.140.00.UWPDesktop' { 'Microsoft.VCLibs.x64.14.00.Desktop.appx' }
    'Microsoft.WindowsAppRuntime.1.8' { 'Microsoft.WindowsAppRuntime.1.8.msix' }
    default { throw "Unexpected framework $($dep.Name)" }
  }
  Add-AppxPackage -Path (Join-Path $msix.DirectoryName "Dependencies\x64\$file")
}
Add-AppxPackage -Register -Path $manifest
$registered = Get-AppxPackage -Name NYCTronWindowsExample
if ($registered.InstallLocation -ne $layout -or $registered.Version -ne $identity.Version) {
  throw 'Registration does not point to this build'
}

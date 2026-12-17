# Run in pwsh after nitro-ui-windows build, on a signed-in Windows x64 runner.
$ErrorActionPreference = 'Stop'
$build = Join-Path $env:RUNNER_TEMP 'TronLab/windows/build/Debug'
$evidence = Join-Path $env:RUNNER_TEMP 'evidence/windows'
$archive = Join-Path $evidence 'TronLab-windows-x64-debug.zip'
New-Item -ItemType Directory -Path $evidence -Force | Out-Null
Copy-Item "$env:RUNNER_TEMP/TronLab/runtime.json" $evidence
if ($evidence.Contains(';')) { throw 'Nitro test paths cannot contain semicolons.' }

function Install-TronLabRuntime {
    if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
        throw 'Install the Windows App Runtime 2.7.2 x64 before launching TronLab on this machine.'
    }
    $installer = Join-Path $env:RUNNER_TEMP 'windowsappruntimeinstall-x64.exe'
    $url = 'https://aka.ms/windowsappsdk/2.7/2.7.2/windowsappruntimeinstall-x64.exe'
    Invoke-WebRequest -Uri $url -OutFile $installer -MaximumRedirection 8 -TimeoutSec 180
    $signature = Get-AuthenticodeSignature -FilePath $installer
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch '(^|,\s*)O=Microsoft Corporation(,|$)') {
        throw 'Rejected Windows Runtime installer without a valid Microsoft signature.'
    }
    $setup = Start-Process -FilePath $installer -ArgumentList '--quiet' -PassThru -Wait
    if ($setup.ExitCode -ne 0) { throw "Windows App Runtime installation failed ($($setup.ExitCode))." }
}

function Export-TronLabAutomation([int]$processId) {
    # Windows PowerShell supplies the desktop UI Automation assemblies on hosted runners.
    $probe = @'
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$app = Get-Process -Id PROCESS_ID
$limit = [Diagnostics.Stopwatch]::StartNew()
$expected = @('All records','Active','Platform support','Details','Pick file','New window','Search by name or status')
do {
    $app.Refresh()
    if ($app.HasExited) { throw 'Desktop app exited before automation was ready.' }
    if ($app.MainWindowHandle -ne [IntPtr]::Zero) {
        try {
            $window = [Windows.Automation.AutomationElement]::FromHandle($app.MainWindowHandle)
            $nodes = $window.FindAll([Windows.Automation.TreeScope]::Descendants, [Windows.Automation.Condition]::TrueCondition)
            $controls = foreach ($node in $nodes) {
                $info = $node.Current
                if ($info.Name -and !$info.IsOffscreen) {
                    [pscustomobject]@{name=$info.Name; role=$info.ControlType.ProgrammaticName; enabled=$info.IsEnabled; focusable=$info.IsKeyboardFocusable}
                }
            }
            $available = @($controls | Where-Object { $_.enabled -and $_.focusable } | ForEach-Object { $_.name })
            $missing = @($expected | Where-Object { $_ -notin $available })
            if ($missing.Count -eq 0) {
                ConvertTo-Json -InputObject @($controls) -Compress
                exit 0
            }
        } catch [Windows.Automation.ElementNotAvailableException] {
            # The native controls replace the startup fallback on the next UI turn.
        }
    }
    Start-Sleep -Milliseconds 250
} while ($limit.Elapsed.TotalSeconds -lt 15)
throw "Window or controls did not become ready. Missing $missing"
'@
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($probe.Replace('PROCESS_ID', [string]$processId)))
    $result = Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-NonInteractive','-EncodedCommand',$encoded) -PassThru -RedirectStandardOutput "$evidence/uia.json" -RedirectStandardError "$evidence/uia.stderr.log"
    if (!$result.WaitForExit(22000)) { $result.Kill(); throw 'UI Automation query timed out.' }
    if ($result.ExitCode -ne 0) { throw "UI Automation probe failed ($($result.ExitCode))." }
}

# Test the extracted archive, including its bundled JS and bootstrap DLL, away from build output.
[IO.Compression.ZipFile]::CreateFromDirectory($build, $archive)
$run = Join-Path $env:RUNNER_TEMP 'TronLabUnpacked'
[IO.Compression.ZipFile]::ExtractToDirectory($archive, $run)
$exe = Join-Path $run 'tronlab.exe'
$stdout = Join-Path $evidence 'stdout.log'
$stderr = Join-Path $evidence 'stderr.log'
$previousScript = $env:NITRO_TEST_SCRIPT
try {
    # The host schedules all offsets from the same launch event. PNG encoding runs asynchronously.
    $env:NITRO_TEST_SCRIPT = @(
        '250 resize 1200x800', '500 theme light', '2600 stats',
        "2800 dump $evidence/light.json", "3000 shot $evidence/light.png",
        '5000 theme dark', "6800 dump $evidence/dark.json", "7000 shot $evidence/dark.png",
        '18000 resize 540x780', "19800 dump $evidence/narrow.json", "20000 shot $evidence/narrow.png",
        '22000 stats', '23000 exit'
    ) -join '; '
    foreach ($attempt in 1,2) {
        $process = Start-Process -FilePath $exe -WorkingDirectory $run -ArgumentList '-NitroUINoDevServer','YES' -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
        $ready = [Diagnostics.Stopwatch]::StartNew()
        while (!$process.WaitForExit(200) -and $ready.Elapsed.TotalSeconds -lt 40) {
            $process.Refresh()
            if ($process.MainWindowHandle -ne [IntPtr]::Zero) {
                try { Export-TronLabAutomation $process.Id }
                catch {
                    if (!$process.HasExited) { $process.Kill() }
                    throw
                }
                break
            }
        }
        if (!$process.WaitForExit(60000)) { $process.Kill(); throw 'TronLab timed out.' }
        $process.WaitForExit()
        $log = (Get-Content -Raw $stdout) + [Environment]::NewLine + (Get-Content -Raw $stderr)
        Write-Host $log
        if ($attempt -eq 1 -and $log -match 'NITRO_BOOTSTRAP_ERROR') {
            $log | Set-Content "$evidence/bootstrap.log"
            Install-TronLabRuntime
            continue
        }
        if ($process.ExitCode -ne 0 -or $log -match 'NITRO_\w+_ERROR|NITRO_SHOT_FAILED|NitroUI Renderer Error|NITRO_EXIT .*undelivered_ui_tasks=[1-9]') {
            throw "TronLab reported a runtime error (exit $($process.ExitCode))."
        }
        break
    }
}
finally { $env:NITRO_TEST_SCRIPT = $previousScript }

if ($log -notmatch 'NITRO_FIRST_FRAME process_start_to_first_frame_ms=([\d.]+) launch_to_first_frame_ms=([\d.]+) working_set_mb=(\d+)') {
    throw 'Missing native first-frame metrics.'
}
[ordered]@{
    commit = $env:GITHUB_SHA
    build = 'Debug x64'
    processToFrameMs = [double]$Matches[1]
    launchToFrameMs = [double]$Matches[2]
    workingSetMB = [int]$Matches[3]
    archiveBytes = (Get-Item $archive).Length
    archiveSHA256 = (Get-FileHash -Algorithm SHA256 $archive).Hash
} | ConvertTo-Json | Set-Content "$evidence/timings.json"

$widths = @{}
foreach ($state in 'light','dark','narrow') {
    $tree = Get-Content -Raw "$evidence/$state.json" | ConvertFrom-Json
    if (!$tree.root -or $tree.dark -ne ($state -ne 'light')) { throw "Unexpected $state appearance or missing root." }
    $widths[$state] = $tree.root.frame.width
    $png = [IO.File]::ReadAllBytes("$evidence/$state.png")
    if ($png.Length -lt 256 -or [BitConverter]::ToString($png,0,8) -ne '89-50-4E-47-0D-0A-1A-0A') { throw "Invalid $state PNG." }
}
if ($widths.narrow -ge $widths.light) { throw 'Window did not narrow.' }
if ((Get-FileHash "$evidence/light.png").Hash -eq (Get-FileHash "$evidence/dark.png").Hash) { throw 'Theme captures are identical.' }

# A rendered bitmap can still be a blank root. Verify real native focus targets and clean teardown.
if (!(Test-Path "$evidence/uia.json")) { throw 'No UI Automation tree captured.' }
$elements = Get-Content -Raw "$evidence/uia.json" | ConvertFrom-Json
$focusable = @($elements | Where-Object { $_.enabled -and $_.focusable } | ForEach-Object { $_.name })
foreach ($label in 'All records','Active','Platform support','Details','Pick file','New window','Search by name or status') {
    if ($label -notin $focusable) { throw "Missing enabled keyboard target $label" }
}
if ($log -notmatch 'NITRO_RUNTIME_DESTROYED .*leaked=0 live_views=0 layout_requests=0') {
    throw 'Windows did not release every view and layout request.'
}

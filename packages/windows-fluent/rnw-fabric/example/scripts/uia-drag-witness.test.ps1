# Offline, cross-platform parser and predicate checks. Does not drive a pointer.
. "$PSScriptRoot/uia-drag-witness.ps1"
$ErrorActionPreference = "Stop"
function Assert-Witness($records, [long]$expected) {
  $result = Find-AllowedDragWitness $records 4 100 200
  if ($expected -eq 0) {
    if ($null -ne $result) { throw "Unexpected allowed witness $($result.sequence)" }
  } elseif ($result.sequence -ne $expected) { throw "Expected allowed witness $expected" }
}
function Assert-Rejected([scriptblock]$action, [string]$message) {
  $rejected = $false
  try { & $action | Out-Null } catch { $rejected = $_.Exception.Message -like $message }
  if (-not $rejected) { throw "Expected rejection matching: $message" }
}
$old = @(
  [pscustomobject]@{sequence=0; processId=7; stage="trace-enabled"},
  [pscustomobject]@{sequence=1; processId=7; stage="source-starting"; windowHwnd=100},
  [pscustomobject]@{sequence=2; processId=7; stage="parent-target-set"; windowHwnd=200; surface=12; inputReady=$true},
  [pscustomobject]@{sequence=3; processId=7; stage="parent-drop-over"; windowHwnd=200; surface=12; inside=$true; allowed=$true; escapeSeen=$false},
  [pscustomobject]@{sequence=4; processId=7; stage="source-drop-completed"; windowHwnd=100}
)
$start = [pscustomobject]@{sequence=5; processId=7; stage="source-starting"; windowHwnd=100}
$target = [pscustomobject]@{sequence=6; processId=7; stage="parent-target-set"; windowHwnd=200; surface=13; inputReady=$true}
$over = [pscustomobject]@{sequence=7; processId=7; stage="parent-drop-over"; windowHwnd=200; surface=13; inside=$true; allowed=$true; escapeSeen=$false}
$prefix = $old + $start + $target
Assert-Witness $prefix 0
Assert-Witness ($prefix + $over) 7
$over.windowHwnd = 201
Assert-Witness ($prefix + $over) 0
$over.windowHwnd = 200; $over.surface = 12
Assert-Witness ($prefix + $over) 0
$over.surface = 13; $over.inside = $false
Assert-Witness ($prefix + $over) 0
$over.inside = $true; $over.escapeSeen = $true
Assert-Witness ($prefix + $over) 0
$over.escapeSeen = $false
$leave = [pscustomobject]@{sequence=8; processId=7; stage="parent-drop-leave"; windowHwnd=200; surface=13; inside=$false; allowed=$false; escapeSeen=$false}
Assert-Witness ($prefix + $over + $leave) 0
$ended = [pscustomobject]@{sequence=8; processId=7; stage="source-drop-completed"; windowHwnd=100}
Assert-Rejected { Assert-Witness ($prefix + $over + $ended) 0 } "*ended before*"
$start.windowHwnd = 101
Assert-Rejected { Assert-Witness ($prefix + $over) 0 } "*different native drag*"
$start.windowHwnd = 100
$path = [IO.Path]::GetTempFileName()
try {
  $content = ($prefix | ForEach-Object { ConvertTo-Json -InputObject $_ -Compress }) -join "`n"
  [IO.File]::WriteAllText($path, ($content + "`n" + '{"sequence":7'))
  $partial = @(Read-DragWitnessRecords $path 7)
  if ($partial.Count -ne 7 -or $partial[-1].sequence -ne 6) { throw "Partial final append must be ignored" }
  Assert-Witness $partial 0
  [IO.File]::AppendAllText($path, (',"processId":7,"stage":"parent-drop-over","windowHwnd":200,"surface":13,"inside":true,"allowed":true,"escapeSeen":false}' + "`n"))
  Assert-Witness @(Read-DragWitnessRecords $path 7) 7
  Assert-Rejected { Read-DragWitnessRecords $path 8 } "*foreign process*"
  [IO.File]::AppendAllText($path, ((ConvertTo-Json -InputObject $over -Compress) + "`n"))
  Assert-Rejected { Read-DragWitnessRecords $path 7 } "*non-monotonic*"
} finally { [IO.File]::Delete($path) }
Write-Host "Accepted drag witness checks passed."

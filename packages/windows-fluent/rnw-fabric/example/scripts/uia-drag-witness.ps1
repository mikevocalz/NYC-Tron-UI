# This readiness observation is not drag acceptance: the driver still checks
# the post-release native effect, document ownership and transfer count.
function Read-DragWitnessRecords([string]$path, [int]$pidExpected) {
  $stream = [IO.File]::Open($path, [IO.FileMode]::Open, [IO.FileAccess]::Read, ([IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete))
  try {
    $length = $stream.Length
    if ($length -gt 262144) { throw "Native drag readiness trace exceeded its byte budget" }
    $bytes = [byte[]]::new([int]$length)
    $total = 0
    while ($total -lt $length) {
      $n = $stream.Read($bytes, $total, [int]$length - $total)
      if (!$n) { break }
      $total += $n
    }
    $body = [Text.Encoding]::UTF8.GetString($bytes, 0, $total).TrimStart([char]0xFEFF)
  } finally { $stream.Dispose() }
  # A concurrent append can be cut in the middle of JSON or UTF-8. Only parse
  # complete, newline-terminated records; the next read sees the remainder.
  $end = $body.LastIndexOf("`n")
  if ($end -lt 0) { return }
  $prior = -1
  foreach ($line in $body.Substring(0, $end).Split("`n")) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    $record = ConvertFrom-Json -InputObject $line -ErrorAction Stop
    if ($null -eq $record.sequence -or $record.processId -ne $pidExpected -or $record.sequence -le $prior) {
      throw "Native drag readiness trace has a foreign process or non-monotonic sequence"
    }
    $prior = $record.sequence
    $record
  }
}

function Find-AllowedDragWitness($records, [long]$watermark, [long]$sourceHwnd, [long]$targetHwnd) {
  $start = 0; $surface = 0; $allowed = $null
  foreach ($record in $records) {
    if ($record.sequence -le $watermark) { continue }
    switch ($record.stage) {
      "source-starting" {
        if ($start -or $record.windowHwnd -ne $sourceHwnd) { throw "A different native drag started before release" }
        $start = $record.sequence
      }
      { $_ -in @("source-drop-completed", "broker-cancelled", "broker-native-completed") } {
        if ($start) { throw "The native drag ended before the target was ready" }
      }
      "parent-target-set" {
        $surface = if ($start -and $record.windowHwnd -eq $targetHwnd -and $record.inputReady -eq $true) { [long]$record.surface } else { 0 }
        $allowed = $null
      }
      { $_ -in @("parent-drop-enter", "parent-drop-over", "parent-drop-leave", "parent-drop-failed") } {
        if ($surface -and $record.windowHwnd -eq $targetHwnd -and $record.surface -eq $surface) {
          $allowed = if ($record.stage -in @("parent-drop-enter", "parent-drop-over") -and $record.inside -eq $true -and $record.allowed -eq $true -and $record.escapeSeen -eq $false) { $record } else { $null }
        }
      }
    }
  }
  $allowed
}

# Visible demo shown in the recorded terminal: install the built cadence.exe for the current user, then run it.
$ErrorActionPreference = 'Continue'
$Host.UI.RawUI.WindowTitle = 'Cadence for Windows - install and run (CI runner VM)'
function Type-Line($text) { Write-Host -NoNewline 'PS> ' -ForegroundColor Green; foreach ($c in $text.ToCharArray()) { Write-Host -NoNewline $c; Start-Sleep -Milliseconds 35 }; Write-Host ''; Start-Sleep -Milliseconds 400 }
$zip = $env:CADENCE_EXE
Clear-Host
Write-Host 'Cadence for Windows: install and first run (GitHub-hosted Windows runner VM, not a real PC)' -ForegroundColor Cyan
Write-Host ''
Type-Line 'Get-Item .\cadence.exe | Select-Object Name, Length'
Get-Item $zip | Select-Object Name, Length | Format-Table | Out-String | Write-Host
Start-Sleep -Seconds 2
Type-Line 'New-Item -ItemType Directory -Force "$HOME\.local\bin" | Out-Null; Copy-Item .\cadence.exe "$HOME\.local\bin\cadence.exe"'
$bin = Join-Path $HOME '.local\bin'; New-Item -ItemType Directory -Force $bin | Out-Null; Copy-Item $zip (Join-Path $bin 'cadence.exe') -Force
$env:Path = "$bin;$env:Path"
$env:HOME = Join-Path $env:RUNNER_TEMP 'demo-home'; New-Item -ItemType Directory -Force $env:HOME | Out-Null
Type-Line 'cadence --version'
& cadence --version 2>&1 | Out-String | Write-Host
Start-Sleep -Seconds 2
Type-Line 'cadence --help'
& cadence --help 2>&1 | Select-Object -First 22 | Out-String | Write-Host
Start-Sleep -Seconds 4
Type-Line 'cadence setup claude-code --print'
& cadence setup claude-code --print 2>&1 | Select-Object -First 18 | Out-String | Write-Host
Start-Sleep -Seconds 5
Write-Host 'Done. Nothing was applied: --print only shows the plan.' -ForegroundColor Cyan
Start-Sleep -Seconds 6

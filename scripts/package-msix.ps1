# Packs dist\cadence.exe into a self-signed MSIX. Free tools only: makeappx and signtool come with the Windows SDK
# that is already on the runner. UNTESTED until a CI run executes it. The certificate is a throwaway dev certificate:
# it proves the package builds and installs for testing, it does NOT make a release anyone else can trust.
param(
  [string]$Exe = "dist\cadence.exe",
  [string]$Out = "dist\cadence-dev.msix",
  [string]$Version = "0.0.0.1"
)
$ErrorActionPreference = "Stop"
$publisher = "CN=Cadence Windows port dev"
$stage = Join-Path $env:RUNNER_TEMP "msix-stage"
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path "$stage\Assets" | Out-Null
Copy-Item $Exe "$stage\cadence.exe"
# A 1x1 PNG is enough for the logo slot of a dev build.
[IO.File]::WriteAllBytes("$stage\Assets\logo.png", [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="))
(Get-Content packaging\windows\AppxManifest.xml.in -Raw).Replace("@VERSION@", $Version).Replace("@PUBLISHER@", $publisher) |
  Set-Content "$stage\AppxManifest.xml" -Encoding utf8
$sdk = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin\10.*\x64\makeappx.exe" |
    Where-Object { Test-Path (Join-Path $_.DirectoryName "signtool.exe") } |
    Sort-Object { [version]$_.Directory.Parent.Name } -Descending | Select-Object -First 1 | ForEach-Object { $_.Directory }
if (-not $sdk) { throw "no Windows SDK with makeappx.exe and signtool.exe found" }
Write-Host "using SDK tools in $($sdk.FullName)"
$makeappx = Join-Path $sdk.FullName "makeappx.exe"
$signtool = Join-Path $sdk.FullName "signtool.exe"
& $makeappx pack /d $stage /p $Out /o
if ($LASTEXITCODE -ne 0) { throw "makeappx failed: $LASTEXITCODE" }
$cert = New-SelfSignedCertificate -Type Custom -Subject $publisher -KeyUsage DigitalSignature -FriendlyName "Cadence dev" `
  -CertStoreLocation "Cert:\CurrentUser\My" -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
& $signtool sign /fd SHA256 /sha1 $cert.Thumbprint $Out
if ($LASTEXITCODE -ne 0) { throw "signtool failed: $LASTEXITCODE" }
Get-Item $Out | Format-List Name, Length
Get-AuthenticodeSignature $Out | Format-List Status, StatusMessage, SignerCertificate

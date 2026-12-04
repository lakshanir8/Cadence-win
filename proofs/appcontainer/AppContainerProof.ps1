<#
 AppContainer proofs for Cadence-win. Free tools only: Windows built-ins (userenv.dll P/Invoke, icacls, cmd.exe, curl.exe).
 (a) a process in an AppContainer WITHOUT the internetClient capability fails a network connection.
 (b) the same kind of process can read and write the ONE folder granted to its AppContainer SID, and
     cannot write to or read from a second folder that was not granted.
 Controls: the same connection from a normal process must succeed, and from an AppContainer WITH
 internetClient must succeed. If a control fails, proof (a) is reported INCONCLUSIVE, never PASS.
 Output: proofs/out/appcontainer-results.json and appcontainer-log.txt. Exit code 0 only if both proofs PASS.
#>
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:SystemDrive 'CadenceWinProof'
$granted = Join-Path $root 'granted'
$denied = Join-Path $root 'denied'
$outDir = Join-Path (Split-Path -Parent (Split-Path -Parent $PSCommandPath)) 'out'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$log = Join-Path $outDir 'appcontainer-log.txt'
function Log($m) { $l = "[{0}] {1}" -f (Get-Date -Format o), $m; Write-Host $l; Add-Content -Path $log -Value $l }
Set-Content -Path $log -Value "AppContainer proof log"
Log ("OS: " + [System.Environment]::OSVersion.VersionString + " | PowerShell " + $PSVersionTable.PSVersion)

function ReadTxt([string]$dir, [string]$n) { $f = Join-Path $dir $n; if (Test-Path -LiteralPath $f) { (Get-Content -LiteralPath $f -Raw).Trim() } else { 'no-result' } }

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class AC {
  [StructLayout(LayoutKind.Sequential)] public struct SID_AND_ATTRIBUTES { public IntPtr Sid; public uint Attributes; }
  [StructLayout(LayoutKind.Sequential)] public struct SECURITY_CAPABILITIES { public IntPtr AppContainerSid; public IntPtr Capabilities; public uint CapabilityCount; public uint Reserved; }
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct STARTUPINFO {
    public int cb; public string lpReserved; public string lpDesktop; public string lpTitle;
    public int dwX; public int dwY; public int dwXSize; public int dwYSize; public int dwXCountChars; public int dwYCountChars;
    public int dwFillAttribute; public int dwFlags; public short wShowWindow; public short cbReserved2;
    public IntPtr lpReserved2; public IntPtr hStdInput; public IntPtr hStdOutput; public IntPtr hStdError; }
  [StructLayout(LayoutKind.Sequential)] public struct STARTUPINFOEX { public STARTUPINFO StartupInfo; public IntPtr lpAttributeList; }
  [StructLayout(LayoutKind.Sequential)] public struct PROCESS_INFORMATION { public IntPtr hProcess; public IntPtr hThread; public int dwProcessId; public int dwThreadId; }

  [DllImport("userenv.dll", CharSet=CharSet.Unicode)] static extern int CreateAppContainerProfile(string name, string display, string desc, IntPtr caps, uint capCount, out IntPtr sid);
  [DllImport("userenv.dll", CharSet=CharSet.Unicode)] static extern int DeriveAppContainerSidFromAppContainerName(string name, out IntPtr sid);
  [DllImport("userenv.dll", CharSet=CharSet.Unicode)] static extern int DeleteAppContainerProfile(string name);
  [DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool ConvertSidToStringSid(IntPtr sid, out IntPtr str);
  [DllImport("advapi32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool ConvertStringSidToSid(string s, out IntPtr sid);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool InitializeProcThreadAttributeList(IntPtr list, int count, int flags, ref IntPtr size);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool UpdateProcThreadAttribute(IntPtr list, uint flags, IntPtr attr, IntPtr value, IntPtr size, IntPtr prev, IntPtr ret);
  [DllImport("kernel32.dll")] static extern void DeleteProcThreadAttributeList(IntPtr list);
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool CreateProcessW(string app, string cmd, IntPtr pa, IntPtr ta, bool inherit, uint flags, IntPtr env, string cwd, ref STARTUPINFOEX si, out PROCESS_INFORMATION pi);
  [DllImport("kernel32.dll", SetLastError=true)] static extern uint WaitForSingleObject(IntPtr h, uint ms);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool GetExitCodeProcess(IntPtr h, out uint code);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);

  public static string CreateProfile(string name) {
    IntPtr sid;
    int hr = CreateAppContainerProfile(name, name, "Cadence-win proof", IntPtr.Zero, 0, out sid);
    if (hr == unchecked((int)0x800700B7)) { hr = DeriveAppContainerSidFromAppContainerName(name, out sid); }
    if (hr != 0) throw new Exception("CreateAppContainerProfile failed hr=0x" + hr.ToString("X8"));
    return SidToString(sid);
  }
  public static void DeleteProfile(string name) { DeleteAppContainerProfile(name); }
  static string SidToString(IntPtr sid) {
    IntPtr p; if (!ConvertSidToStringSid(sid, out p)) throw new Exception("ConvertSidToStringSid " + Marshal.GetLastWin32Error());
    return Marshal.PtrToStringUni(p);
  }
  // Runs cmdline inside the AppContainer; returns exit code, or -1 on launch failure (message in err).
  public static long Run(string name, bool internetClient, string cmdline, string cwd, out string err) {
    err = "";
    IntPtr sid; int hr = DeriveAppContainerSidFromAppContainerName(name, out sid);
    if (hr != 0) { err = "Derive hr=0x" + hr.ToString("X8"); return -1; }
    IntPtr capsPtr = IntPtr.Zero; uint capCount = 0;
    if (internetClient) {
      IntPtr capSid; if (!ConvertStringSidToSid("S-1-15-3-1", out capSid)) { err = "cap sid"; return -1; }
      SID_AND_ATTRIBUTES sa = new SID_AND_ATTRIBUTES(); sa.Sid = capSid; sa.Attributes = 4;
      capsPtr = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(SID_AND_ATTRIBUTES)));
      Marshal.StructureToPtr(sa, capsPtr, false); capCount = 1;
    }
    SECURITY_CAPABILITIES sc = new SECURITY_CAPABILITIES();
    sc.AppContainerSid = sid; sc.Capabilities = capsPtr; sc.CapabilityCount = capCount;
    IntPtr scPtr = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(SECURITY_CAPABILITIES)));
    Marshal.StructureToPtr(sc, scPtr, false);
    IntPtr size = IntPtr.Zero;
    InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref size);
    IntPtr list = Marshal.AllocHGlobal(size);
    if (!InitializeProcThreadAttributeList(list, 1, 0, ref size)) { err = "InitAttr " + Marshal.GetLastWin32Error(); return -1; }
    if (!UpdateProcThreadAttribute(list, 0, (IntPtr)0x00020009, scPtr, (IntPtr)Marshal.SizeOf(typeof(SECURITY_CAPABILITIES)), IntPtr.Zero, IntPtr.Zero)) { err = "UpdateAttr " + Marshal.GetLastWin32Error(); return -1; }
    STARTUPINFOEX si = new STARTUPINFOEX();
    si.StartupInfo.cb = Marshal.SizeOf(typeof(STARTUPINFOEX)); si.lpAttributeList = list;
    PROCESS_INFORMATION pi;
    uint flags = 0x00080000 | 0x08000000; // EXTENDED_STARTUPINFO_PRESENT | CREATE_NO_WINDOW
    if (!CreateProcessW(null, cmdline, IntPtr.Zero, IntPtr.Zero, false, flags, IntPtr.Zero, cwd, ref si, out pi)) {
      err = "CreateProcessW win32=" + Marshal.GetLastWin32Error(); DeleteProcThreadAttributeList(list); return -1; }
    uint w = WaitForSingleObject(pi.hProcess, 90000);
    uint code = 0xFFFFFFFF; GetExitCodeProcess(pi.hProcess, out code);
    CloseHandle(pi.hProcess); CloseHandle(pi.hThread); DeleteProcThreadAttributeList(list);
    if (w != 0) { err = "timeout waiting for child"; return -2; }
    return (long)code;
  }
}
'@

function Lock-Folder($path, $extraSid) {
  New-Item -ItemType Directory -Force -Path $path | Out-Null
  & icacls $path /inheritance:r | Out-Null
  & icacls $path /grant "*S-1-5-18:(OI)(CI)F" "*S-1-5-32-544:(OI)(CI)F" "${env:USERNAME}:(OI)(CI)F" | Out-Null
  if ($extraSid) { & icacls $path /grant "*${extraSid}:(OI)(CI)M" | Out-Null }
}

$results = [ordered]@{ started = (Get-Date -Format o); os = [System.Environment]::OSVersion.VersionString }
$acName = 'CadenceWin.Proof.' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$exit = 1
try {
  if (Test-Path $root) { Remove-Item -Recurse -Force $root }
  $sid = [AC]::CreateProfile($acName)
  Log "AppContainer profile $acName created, SID $sid"
  $results.appContainerSid = $sid
  Lock-Folder $granted $sid
  Lock-Folder $denied $null
  Set-Content -Path (Join-Path $denied 'secret.txt') -Value 'TOP-SECRET-OUTSIDE-GRANT'
  Log ("ACL granted folder: " + ((& icacls $granted) -join ' | '))
  Log ("ACL denied folder: " + ((& icacls $denied) -join ' | '))

  # batch files run inside the container (written by us, readable via the granted folder ACL)
  $netCmd = @'
@echo off
curl.exe -sS -m 12 -o NUL https://example.com 2> "%~dp0net_err_%1.txt"
>"%~dp0net_exit_%1.txt" echo %ERRORLEVEL%
'@
  Set-Content -Path (Join-Path $granted 'net.cmd') -Value $netCmd -Encoding ASCII
  $dataCmd = @'
@echo off
>"%~dp0w.txt" echo cadence-ac-write-ok
>"%~dp0w_exit.txt" echo %ERRORLEVEL%
type "%~dp0w.txt" > "%~dp0rb.txt"
>"%~1\x.txt" echo should-not-work
>"%~dp0denied_write_exit.txt" echo %ERRORLEVEL%
type "%~1\secret.txt" > "%~dp0leak.txt"
>"%~dp0denied_read_exit.txt" echo %ERRORLEVEL%
'@
  Set-Content -Path (Join-Path $granted 'data.cmd') -Value $dataCmd -Encoding ASCII
  $cmdExe = Join-Path $env:SystemRoot 'System32\cmd.exe'

  # Diagnostics: which basic operations work inside the container (exit codes only)
  $diag = [ordered]@{}
  $diagCmds = [ordered]@{
    'cmd_exit7'      = "$cmdExe /c exit 7"
    'dir_granted'    = "$cmdExe /c dir $granted"
    'type_batch'     = "$cmdExe /c type $granted\net.cmd"
    'echo_to_file'   = "$cmdExe /c echo hi>$granted\diag_echo.txt"
    'run_batch_echo' = "$cmdExe /c $granted\data.cmd $denied"
  }
  foreach ($k in $diagCmds.Keys) { $e2 = ''; $c = [AC]::Run($acName, $false, $diagCmds[$k], $granted, [ref]$e2); $diag[$k] = "exit=$c $e2"; Log "diag $k : exit=$c $e2" }
  Log ("ACL of net.cmd: " + ((& icacls (Join-Path $granted 'net.cmd')) -join ' | '))
  Log ("granted dir listing: " + ((Get-ChildItem $granted | ForEach-Object Name) -join ', '))
  $results.diagnostics = $diag

  # Control 1: normal process, network must work
  & curl.exe -sS -m 12 -o NUL https://example.com 2>$null
  $ctl1 = $LASTEXITCODE
  Log "Control 1 (normal process, curl exit): $ctl1"

  # Control 2: AppContainer WITH internetClient, network must work
  $err = ''
  $r2 = [AC]::Run($acName, $true, "$cmdExe /c $granted\net.cmd withnet", $granted, [ref]$err)
  $withExit = ReadTxt $granted 'net_exit_withnet.txt'
  Log "Control 2 (AppContainer + internetClient): launcher=$r2 $err ; curl exit=$withExit"

  # Proof (a): AppContainer WITHOUT internetClient
  $r1 = [AC]::Run($acName, $false, "$cmdExe /c $granted\net.cmd nonet", $granted, [ref]$err)
  $noExit = ReadTxt $granted 'net_exit_nonet.txt'
  $noErrText = ReadTxt $granted 'net_err_nonet.txt'
  Log "Proof (a) (AppContainer, no capabilities): launcher=$r1 $err ; curl exit=$noExit ; curl stderr=$noErrText"

  $controlsOk = ($ctl1 -eq 0) -and ($withExit -eq '0')
  if ($noExit -eq 'no-result') { $aStatus = 'INCONCLUSIVE (child produced no result)' }
  elseif (-not $controlsOk) { $aStatus = 'INCONCLUSIVE (a control failed, so a failure here proves nothing)' }
  elseif ($noExit -ne '0') { $aStatus = 'PASS' }
  else { $aStatus = 'FAIL (connection succeeded without internetClient)' }
  $results.proofA = [ordered]@{ status = $aStatus; control_normal_curl_exit = $ctl1; control_internetClient_curl_exit = $withExit; no_capability_curl_exit = $noExit; no_capability_curl_stderr = $noErrText }

  # Proof (b): granted folder read+write, denied folder blocked
  $r3 = [AC]::Run($acName, $false, "$cmdExe /c $granted\data.cmd $denied", $granted, [ref]$err)
  Log "Proof (b) launcher=$r3 $err"
  $wExit = ReadTxt $granted 'w_exit.txt'; $rb = ReadTxt $granted 'rb.txt'; $dw = ReadTxt $granted 'denied_write_exit.txt'; $dr = ReadTxt $granted 'denied_read_exit.txt'; $leak = ReadTxt $granted 'leak.txt'
  $writtenFromOutside = ReadTxt $granted 'w.txt'
  $deniedFileExists = Test-Path "$denied\x.txt"
  Log "write_exit=$wExit readback='$rb' file_seen_outside='$writtenFromOutside' denied_write_exit=$dw denied_file_created=$deniedFileExists denied_read_exit=$dr leak_text='$leak'"
  $okWrite = ($wExit -eq '0') -and ($writtenFromOutside -eq 'cadence-ac-write-ok')
  $okRead = ($rb -eq 'cadence-ac-write-ok')
  $okDeniedW = ($dw -ne '0') -and (-not $deniedFileExists) -and ($dw -ne 'no-result')
  $okDeniedR = ($leak -notmatch 'TOP-SECRET') -and ($dr -ne '0') -and ($dr -ne 'no-result')
  if ($wExit -eq 'no-result') { $bStatus = 'INCONCLUSIVE (child produced no result)' }
  elseif ($okWrite -and $okRead -and $okDeniedW -and $okDeniedR) { $bStatus = 'PASS' }
  else { $bStatus = 'FAIL' }
  $results.proofB = [ordered]@{ status = $bStatus; granted_write_ok = $okWrite; granted_read_ok = $okRead; denied_write_blocked = $okDeniedW; denied_read_blocked = $okDeniedR }
  if ($aStatus -eq 'PASS' -and $bStatus -eq 'PASS') { $exit = 0 }
}
catch {
  Log ("ERROR: " + $_.Exception.Message)
  $results.error = $_.Exception.Message
}
finally {
  try { [AC]::DeleteProfile($acName) } catch {}
  $results.finished = (Get-Date -Format o)
  $results | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $outDir 'appcontainer-results.json')
  Log ("RESULT: " + ($results | ConvertTo-Json -Depth 5 -Compress))
}
exit $exit

<#
 AppContainer GPU / window test for windows-ui (workstream ws/ui).
 Question: can cadence-ui.exe (egui + wgpu) open a window and get a GPU adapter inside an AppContainer
 that has NO capabilities (no internetClient)? Each variant runs in a normal process (control) and in the
 container, with WGPU_BACKEND unset, dx12, vulkan and gl. The exe is started with --smoke FILE and
 writes FILE itself (SMOKE-OK / SMOKE-FAIL). No FILE means it crashed or never started: reported as NO-RESULT.
 The Add-Type block below is copied from proofs/appcontainer/AppContainerProof.ps1 (ws/ci-proofs).
 Usage: ./AppContainerUiProbe.ps1 -Exe path\to\cadence-ui.exe
 Output: windows-ui/out/ui-appcontainer-results.json and log. Free tools only.
#>
param([Parameter(Mandatory=$true)][string]$Exe, [string]$Name = 'egui', [switch]$CopyDir)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:SystemDrive ('CadenceWinUiProbe_' + $Name)
$granted = Join-Path $root 'granted'
$outDir = Join-Path (Split-Path -Parent (Split-Path -Parent $PSCommandPath)) 'out'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$log = Join-Path $outDir "ui-appcontainer-log-$Name.txt"
function Log($m) { $l = "[{0}] {1}" -f (Get-Date -Format o), $m; Write-Host $l; Add-Content -Path $log -Value $l }
Set-Content -Path $log -Value "UI AppContainer probe log"
Log ("OS: " + [System.Environment]::OSVersion.VersionString)
function ReadTxt([string]$f) { if (Test-Path -LiteralPath $f) { $c = Get-Content -LiteralPath $f -Raw; if ($null -eq $c) { '(empty file)' } else { $c.Trim() } } else { 'NO-RESULT' } }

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

$results = [ordered]@{ started = (Get-Date -Format o); os = [System.Environment]::OSVersion.VersionString; variants = @() }
$acName = 'CadenceWin.UiProbe.' + [guid]::NewGuid().ToString('N').Substring(0, 10)
$exit = 1
try {
  if (Test-Path $root) { Remove-Item -Recurse -Force $root }
  $sid = [AC]::CreateProfile($acName)
  Log "AppContainer $acName, SID $sid"
  Lock-Folder $granted $sid
  if ($CopyDir) { Copy-Item -Path (Join-Path (Split-Path -Parent $Exe) '*') -Destination $granted -Recurse -Force }
  else { Copy-Item -LiteralPath $Exe -Destination (Join-Path $granted (Split-Path -Leaf $Exe)) }
  $exeIn = Join-Path $granted (Split-Path -Leaf $Exe)
  $cmdExe = Join-Path $env:SystemRoot 'System32\cmd.exe'
  $variants = @('', 'dx12', 'vulkan', 'gl')
  foreach ($v in $variants) {
    $tag = if ($v) { $v } else { 'default' }
    foreach ($where in @('normal', 'appcontainer')) {
      $res = Join-Path $granted "smoke_${where}_$tag.txt"
      $errf = Join-Path $granted "stderr_${where}_$tag.txt"
      Remove-Item -ErrorAction SilentlyContinue $res, $errf
      if ($v) { $env:WGPU_BACKEND = $v } else { Remove-Item Env:WGPU_BACKEND -ErrorAction SilentlyContinue }
      $env:CADENCE_CLI = Join-Path $env:SystemRoot "System32\cmd.exe"   # a program that exists in the container: spawn must succeed, JSON will not parse
      $line = "`"`"$exeIn`" --smoke `"$res`" 2> `"$errf`"`""
      $launcher = ''
      if ($where -eq 'normal') {
        $p = Start-Process -FilePath $cmdExe -ArgumentList "/c $line" -PassThru -WindowStyle Hidden
        if (-not $p.WaitForExit(90000)) { $p.Kill(); $launcher = 'timeout' } else { $launcher = "exit=$($p.ExitCode)" }
      } else {
        $err = ''
        $r = [AC]::Run($acName, $false, "$cmdExe /c $line", $granted, [ref]$err)
        $launcher = "launcher=$r $err"
      }
      $txt = ReadTxt $res; $se = ReadTxt $errf
      $ok = $txt.StartsWith('SMOKE-OK')
      Log "[$where/$tag] $launcher :: $($txt -replace '\s+',' ') :: stderr=$($se -replace '\s+',' ')"
      $results.variants += [ordered]@{ where = $where; backend_env = $tag; ok = $ok; launcher = $launcher; result = $txt; stderr = $se }
    }
  }
  $acDefault = $results.variants | Where-Object { $_.where -eq 'appcontainer' -and $_.backend_env -eq 'default' }
  $results.summary = if ($acDefault.ok) { 'PASS: default backend opened a window and got an adapter inside the AppContainer' } else { 'FAIL or NO-RESULT for the default backend in the AppContainer; see variants' }
  if ($acDefault.ok) { $exit = 0 }
}
catch { Log ("ERROR: " + $_.Exception.Message); $results.error = $_.Exception.Message }
finally {
  try { [AC]::DeleteProfile($acName) } catch {}
  $results.finished = (Get-Date -Format o)
  $results | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $outDir "ui-appcontainer-results-$Name.json")
  Log ("SUMMARY: " + $results.summary)
}
exit $exit

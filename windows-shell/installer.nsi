; Cadence for Windows installer (NSIS, free). Builds out/cadence-setup.exe.
; Unsigned for now: expect a SmartScreen prompt on first run.

!include "MUI2.nsh"

Name "Cadence"
OutFile "out\cadence-setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Cadence"
RequestExecutionLevel user

!define MUI_ABORTWARNING

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Section "Cadence"
  SetOutPath "$INSTDIR"
  File "target\release\cadence-shell.exe"
  WriteUninstaller "$INSTDIR\uninstall-cadence.exe"
  CreateDirectory "$SMPROGRAMS\Cadence"
  CreateShortcut "$SMPROGRAMS\Cadence\Cadence.lnk" "$INSTDIR\cadence-shell.exe"
  CreateShortcut "$DESKTOP\Cadence.lnk" "$INSTDIR\cadence-shell.exe"
  ; Optional autostart, off by default: the app's tray menu ("Start at login") writes the Run key.
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Cadence" "DisplayName" "Cadence"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Cadence" "UninstallString" "$INSTDIR\uninstall-cadence.exe"
SectionEnd

Section "Uninstall"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Cadence"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Cadence"
  Delete "$SMPROGRAMS\Cadence\Cadence.lnk"
  RMDir "$SMPROGRAMS\Cadence"
  Delete "$DESKTOP\Cadence.lnk"
  Delete "$INSTDIR\cadence-shell.exe"
  Delete "$INSTDIR\uninstall-cadence.exe"
  RMDir "$INSTDIR"
SectionEnd

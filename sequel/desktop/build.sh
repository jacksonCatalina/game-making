#!/bin/bash
# Builds the installers. Needs: npm (electron packager), makensis, rcodesign, zip.   usage: build.sh TOOLS_DIR OUT_DIR
set -e; H="$(cd "$(dirname "$0")" && pwd)"; T="$1"; O="$2"; E=37.10.3; N="Brews and Bluegills 2 House vs House"; mkdir -p "$O"; A="$O/app"; mkdir -p "$A"; cp "$H"/{package.json,main.js,preload.js,icon.png} "$A/"; mkdir -p "$A/game"; cp -r "$H/../game/." "$A/game/"
cat > "$T/pack.mjs" <<X
import {packager} from '@electron/packager'; const [,, plat, arch] = process.argv;
await packager({dir: '$A', out: '$O', name: '$N', platform: plat, arch, electronVersion: '$E', overwrite: true, asar: true, icon: '$H/icon', appBundleId: 'com.bluegills.two.versus', appCategoryType: 'public.app-category.games', win32metadata: {ProductName: '$N', FileDescription: '$N'}, quiet: true, prune: false}); console.log('packed', plat, arch);
X
cd "$T"; for p in "win32 x64" "darwin arm64" "darwin x64"; do node pack.mjs $p & done; wait
# the game's own files go in uncompressed (they already are), so all the installers can share them on the website
# only English is needed
find "$O/$N-win32-x64/locales" -name '*.pak' ! -name 'en-US.pak' -delete; find "$O"/*darwin*/*.app -name '*.lproj' ! -name 'en.lproj' -prune -exec rm -r {} +
# an "ad hoc" signature: free, and new Macs won't open an app without one
R="$(find "$T/.." -name rcodesign -type f | head -1)"; cat > "$O/ent.plist" <<X
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/><key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/><key>com.apple.security.cs.disable-library-validation</key><true/></dict></plist>
X
cat > "$O/setup.nsi" <<X
Unicode true
!include "MUI2.nsh"
Name "$N"
OutFile "$O/Brews-and-Bluegills-2-House-vs-House-Windows-Setup.exe"
InstallDir "\$LOCALAPPDATA\\Programs\\$N"
RequestExecutionLevel user
SetCompressor lzma
!define MUI_ICON "$H/icon.ico"
!define MUI_UNICON "$H/icon.ico"
!define MUI_WELCOMEPAGE_TITLE "Brews and Bluegills 2 House vs House"
!define MUI_WELCOMEPAGE_TEXT "Thin Ice, Thinner Excuses.\$\\r\$\\n\$\\r\$\\nTwo players, one computer or two. Grab a buddy, plug in a controller or share the keyboard, and click Next.\$\\r\$\\n\$\\r\$\\nHoney, it's the LAST time. This year."
!define MUI_FINISHPAGE_RUN "\$INSTDIR\\$N.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Go fishin' right now"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section
  SetOutPath "\$INSTDIR"
  File /r /x app.asar "$O/$N-win32-x64/*.*"
  SetOutPath "\$INSTDIR\\resources"
  SetCompress off
  File "$O/$N-win32-x64/resources/app.asar"
  SetCompress auto
  SetOutPath "\$INSTDIR"
  File "$H/icon.ico"
  CreateShortCut "\$DESKTOP\\$N.lnk" "\$INSTDIR\\$N.exe" "" "\$INSTDIR\\icon.ico"
  CreateShortCut "\$SMPROGRAMS\\$N.lnk" "\$INSTDIR\\$N.exe" "" "\$INSTDIR\\icon.ico"
  WriteUninstaller "\$INSTDIR\\Uninstall.exe"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BrewsAndBluegills2HouseVsHouse" "DisplayName" "$N"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BrewsAndBluegills2HouseVsHouse" "UninstallString" '"\$INSTDIR\\Uninstall.exe"'
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BrewsAndBluegills2HouseVsHouse" "DisplayIcon" "\$INSTDIR\\icon.ico"
SectionEnd
Section "Uninstall"
  Delete "\$DESKTOP\\$N.lnk"
  Delete "\$SMPROGRAMS\\$N.lnk"
  RMDir /r "\$INSTDIR"
  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BrewsAndBluegills2HouseVsHouse"
SectionEnd
X
for a in arm64 x64; do ( "$R" sign --entitlements-xml-path "$O/ent.plist" "$O/$N-darwin-$a/$N.app" >"$O/sign-$a.log" 2>&1; cd "$O/$N-darwin-$a"; Z="$O/Brews-and-Bluegills-2-House-vs-House-Mac-$([ $a = arm64 ] && echo Apple-chip || echo Intel).zip"; rm -f "$Z"; zip -qry -n .asar "$Z" "$N.app"; echo "mac $a done" ) & done
makensis -V2 "$O/setup.nsi" & wait; ls -la "$O"/*.zip "$O"/*.exe

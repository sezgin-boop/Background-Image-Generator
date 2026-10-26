# Installs Hueloop for After Effects and Premiere Pro on this PC, from PowerShell:
#
#   irm https://hueloop.app/install/windows.ps1 | iex
#
# It downloads the same zip as hueloop.app/plugins and does what its installer does, without the
# zip ever being flagged as downloaded from the internet.
$ErrorActionPreference = 'Stop'
$tmp = Join-Path $env:TEMP ('hueloop-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
  Write-Host 'Downloading Hueloop for After Effects...'
  Invoke-WebRequest -UseBasicParsing 'https://hueloop.app/downloads/hueloop-after-effects.zip' -OutFile "$tmp\hueloop.zip"
  Expand-Archive "$tmp\hueloop.zip" -DestinationPath $tmp -Force
  $src = Join-Path $tmp 'Hueloop for After Effects'
  $dest = Join-Path $env:APPDATA 'Adobe\CEP\extensions\app.hueloop.ae'
  if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
  New-Item -ItemType Directory -Path $dest -Force | Out-Null
  Get-ChildItem $src -Exclude 'install-*', 'README*', 'HOW-TO-*', '*.mcpb' | Copy-Item -Destination $dest -Recurse -Force
  # The panel isn't from Adobe's store, so After Effects is told to load it (CEP 11 and 12, 2023 on).
  foreach ($v in 11, 12, 13) {
    $key = "HKCU:\Software\Adobe\CSXS.$v"
    New-Item -Path $key -Force | Out-Null
    Set-ItemProperty -Path $key -Name PlayerDebugMode -Value '1'
  }
  Write-Host ''
  Write-Host 'Hueloop is installed. Restart After Effects or Premiere Pro, then open Window > Extensions > Hueloop.'
  # Hueloop for Claude (optional): the same panel, driven by Claude, for people with the Claude app.
  $ans = Read-Host 'Do you use the Claude desktop app? Add Hueloop to it too, so you can ask Claude to put backgrounds in your comps [y/N]'
  if ($ans -match '^[yY]') {
    $mcpb = Join-Path $env:USERPROFILE 'Downloads\Hueloop for Claude.mcpb'
    Copy-Item (Join-Path $src 'Hueloop for Claude.mcpb') $mcpb -Force
    Start-Process $mcpb
    Write-Host 'Claude opens and asks to install Hueloop: press Install.'
  }
} finally {
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}

@echo off
rem Installs the Hueloop panel for After Effects and Premiere Pro on this PC (for your user account): double-click it.
rem If Windows says it protected your PC: More info, then Run anyway. Or paste this in PowerShell
rem instead, which needs no zip at all: irm https://hueloop.app/install/windows.ps1 ^| iex
set "DEST=%APPDATA%\Adobe\CEP\extensions\app.hueloop.ae"
robocopy "%~dp0." "%DEST%" /MIR /XF install-*.* README* HOW-TO-* *.mcpb /NFL /NDL /NJH /NJS /NP >nul
if %ERRORLEVEL% GEQ 8 (
  echo Hueloop could not be copied to %DEST%
  pause
  exit /b 1
)
rem The panel is not from Adobe's store, so After Effects is told to load it (CEP 11 and 12, 2023 on).
for %%v in (11 12 13) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo.
echo Hueloop is installed. Restart After Effects or Premiere Pro, then open Window ^> Extensions ^> Hueloop.
rem Hueloop for Claude (optional): the same panel, driven by Claude, for people with the Claude app.
if not exist "%~dp0Hueloop for Claude.mcpb" goto done
echo.
choice /M "Do you use the Claude desktop app? Add Hueloop to it too, so you can ask Claude to put backgrounds in your comps"
if errorlevel 2 goto done
start "" "%~dp0Hueloop for Claude.mcpb"
echo Claude opens and asks to install Hueloop: press Install.
:done
pause

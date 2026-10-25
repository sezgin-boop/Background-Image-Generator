@echo off
rem Installs the Hueloop panel for After Effects on this PC (for your user account): double-click it.
set "DEST=%APPDATA%\Adobe\CEP\extensions\app.hueloop.ae"
robocopy "%~dp0." "%DEST%" /MIR /XF install-*.* README* HOW-TO-* /NFL /NDL /NJH /NJS /NP >nul
if %ERRORLEVEL% GEQ 8 (
  echo Hueloop could not be copied to %DEST%
  pause
  exit /b 1
)
rem The panel is not from Adobe's store, so After Effects is told to load it (CEP 11 and 12, 2023 on).
for %%v in (11 12 13) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo.
echo Hueloop is installed. Restart After Effects, then open Window ^> Extensions ^> Hueloop.
pause

@echo off
setlocal
set "PYEXE="
for /f "delims=" %%I in ('where python 2^>nul') do (
  echo %%I | findstr /I "WindowsApps" >nul
  if errorlevel 1 if not defined PYEXE set "PYEXE=%%I"
)
if not defined PYEXE (
  for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*") do (
    if exist "%%~D\python.exe" set "PYEXE=%%~D\python.exe"
  )
)
if not defined PYEXE (
  py -3 -u "%~dp0yt_host.py"
  exit /b %ERRORLEVEL%
)
"%PYEXE%" -u "%~dp0yt_host.py"

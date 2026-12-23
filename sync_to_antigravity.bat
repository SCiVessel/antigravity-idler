@echo off
setlocal EnableExtensions
chcp 65001 >nul

set "SRC_DIR=%~dp0"
set "PY_EXE="

for /f "delims=" %%P in ('where python 2^>nul') do (
  echo "%%P" | findstr /I "WindowsApps" >nul || (
    if not defined PY_EXE (
      "%%P" -c "import sys; raise SystemExit(0 if sys.version_info>=(3,9) else 1)" >nul 2>nul && set "PY_EXE=%%P"
    )
  )
)
if not defined PY_EXE (
  for /f "delims=" %%P in ('where py 2^>nul') do (
    if not defined PY_EXE (
      for /f "delims=" %%E in ('"%%P" -3 -c "import sys; print(sys.executable)" 2^>nul') do set "PY_EXE=%%E"
    )
  )
)
if not defined PY_EXE (
  for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*") do (
    if not defined PY_EXE if exist "%%~fD\python.exe" (
      "%%~fD\python.exe" -c "import sys; raise SystemExit(0 if sys.version_info>=(3,9) else 1)" >nul 2>nul && set "PY_EXE=%%~fD\python.exe"
    )
  )
)

if not defined PY_EXE (
  echo [ERROR] Python 3.9+ executable not found. Please install Python 3.
  exit /b 1
)

"%PY_EXE%" "%SRC_DIR%scripts\install.py" %*
endlocal

@echo off
setlocal
cd /d "%~dp0"

set "PY="
set "USE_PY=0"

echo ========================================
echo   AI Future Planner - Setup
echo ========================================
echo.

echo [1/3] Checking Python 3...
call :FindPython
if "%USE_PY%"=="0" if not defined PY (
    echo Python 3 not found.
    echo Trying automatic install...
    call :InstallPython
    if errorlevel 1 (
        call :InstallFailed
        exit /b 1
    )
    call :RefreshPath
    call :FindPython
)

if "%USE_PY%"=="0" if not defined PY (
    call :InstallFailed
    exit /b 1
)

call :RefreshPath

call :PrintPythonVersion
if errorlevel 1 (
    echo [ERROR] Python 3 check failed.
    pause
    exit /b 1
)

echo.
echo [2/3] Configuring pip...
call :EnsurePip
if errorlevel 1 (
    echo [ERROR] pip setup failed.
    pause
    exit /b 1
)

echo.
echo [3/3] Checking dependencies (Flask)...
call :EnsureDeps
if errorlevel 1 (
    echo [ERROR] Dependency install failed.
    pause
    exit /b 1
)

echo.
echo ========================================
echo   Environment ready
echo   Open: http://127.0.0.1:5000
echo   Optional: set OPENAI_API_KEY=your_key
echo ========================================
echo.

start "" http://127.0.0.1:5000
call :RunApp
set "EXIT_CODE=%errorlevel%"
pause
exit /b %EXIT_CODE%

REM ---------- Python helpers ----------

:FindPython
set "PY="
set "USE_PY=0"

if exist "%LocalAppData%\Programs\Python" (
    for /d %%d in ("%LocalAppData%\Programs\Python\Python3*") do (
        if exist "%%d\python.exe" (
            "%%d\python.exe" -c "import sys" >nul 2>&1
            if not errorlevel 1 (
                set "PY=%%d\python.exe"
                exit /b 0
            )
        )
    )
)

where py >nul 2>&1
if not errorlevel 1 (
    py -3 -c "import sys" >nul 2>&1
    if not errorlevel 1 (
        set "USE_PY=1"
        exit /b 0
    )
)

for %%P in (python python3) do (
    where %%P >nul 2>&1
    if not errorlevel 1 (
        for /f "delims=" %%i in ('where %%P 2^>nul') do (
            "%%i" -c "import sys" >nul 2>&1
            if not errorlevel 1 (
                set "PY=%%i"
                exit /b 0
            )
        )
    )
)

if exist "%ProgramFiles%\Python312\python.exe" (
    "%ProgramFiles%\Python312\python.exe" -c "import sys" >nul 2>&1
    if not errorlevel 1 (
        set "PY=%ProgramFiles%\Python312\python.exe"
        exit /b 0
    )
)

for %%F in ("%LocalAppData%\Microsoft\WindowsApps\python3.exe" "%LocalAppData%\Microsoft\WindowsApps\python.exe") do (
    if exist %%F (
        "%%F" -c "import sys" >nul 2>&1
        if not errorlevel 1 (
            set "PY=%%~fF"
            exit /b 0
        )
    )
)

exit /b 1

:InstallPython
where winget >nul 2>&1
if not errorlevel 1 (
    echo Installing Python 3.12 via winget...
    winget install -e --id Python.Python.3.12 --scope user --accept-package-agreements --accept-source-agreements
    if not errorlevel 1 (
        echo Python install finished via winget.
        exit /b 0
    )
    echo winget install failed, trying official installer...
)

echo Downloading Python 3.12 installer...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "& {$ErrorActionPreference='Stop';" ^
  "$ver='3.12.7';" ^
  "$url='https://www.python.org/ftp/python/'+$ver+'/python-'+$ver+'-amd64.exe';" ^
  "$out=$env:TEMP+'\python-'+$ver+'-amd64.exe';" ^
  "Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing;" ^
  "$p=Start-Process -FilePath $out -ArgumentList '/quiet','InstallAllUsers=0','PrependPath=1','Include_pip=1' -Wait -PassThru;" ^
  "if ($p.ExitCode -ne 0) { exit $p.ExitCode }}"

if errorlevel 1 exit /b 1
echo Python install finished via installer.
exit /b 0

:RefreshPath
for /f "tokens=2*" %%a in ('reg query "HKCU\Environment" /v Path 2^>nul') do set "PATH=%%b"
for /f "tokens=2*" %%a in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "PATH=%%b;%PATH%"
if exist "%LocalAppData%\Programs\Python" (
    for /d %%d in ("%LocalAppData%\Programs\Python\Python3*") do (
        set "PATH=%%d;%%d\Scripts;%PATH%"
    )
)
exit /b 0

:PrintPythonVersion
if "%USE_PY%"=="1" (
    for /f "tokens=2" %%v in ('py -3 -V 2^>^&1') do (
        echo Python 3 found: py launcher ^(v%%v^)
        exit /b 0
    )
) else (
    for /f "tokens=2" %%v in ('"%PY%" -V 2^>^&1') do (
        echo Python 3 found: %PY% ^(v%%v^)
        exit /b 0
    )
)
exit /b 1

:EnsurePip
call :PyExec -m pip --version >nul 2>&1
if not errorlevel 1 (
    echo pip OK.
    call :PyExec -m pip install --upgrade pip >nul 2>&1
    exit /b 0
)

echo pip not found, bootstrapping...
call :PyExec -m ensurepip --default-pip >nul 2>&1
call :PyExec -m pip install --upgrade pip >nul 2>&1
call :PyExec -m pip --version >nul 2>&1
if errorlevel 1 exit /b 1
echo pip ready.
exit /b 0

:EnsureDeps
call :PyExec -m pip show flask >nul 2>&1
if not errorlevel 1 (
    echo Flask OK.
    exit /b 0
)

echo Flask not found, installing from requirements.txt...
if not exist "requirements.txt" (
    echo requirements.txt missing, installing flask^>=3.0.0...
    call :PyExec -m pip install "flask>=3.0.0"
) else (
    call :PyExec -m pip install -r requirements.txt
)
if errorlevel 1 exit /b 1

call :PyExec -m pip show flask >nul 2>&1
if errorlevel 1 exit /b 1
echo Flask installed.
exit /b 0

:RunApp
if "%USE_PY%"=="1" (
    py -3 main.py
) else (
    "%PY%" main.py
)
exit /b %errorlevel%

:PyExec
if "%USE_PY%"=="1" (
    py -3 %*
) else (
    "%PY%" %*
)
exit /b %errorlevel%

:InstallFailed
echo.
echo [ERROR] Python 3 is required but was not found.
echo.
echo Please try one of the following:
echo.
echo   1. Close this window and run run.bat again.
echo      (Needed if Python was just installed automatically.)
echo.
echo   2. Install Python 3 manually:
echo      - Download: https://www.python.org/downloads/
echo      - Run the installer
echo      - On the first screen, check:
echo          [x] Add python.exe to PATH
echo      - Click "Install Now" and wait until finished
echo.
echo   3. Find your Python install path:
echo      Note: "where python" may show NOTHING if Python is not in PATH.
echo      That does NOT always mean Python is missing.
echo      Try these commands in PowerShell or Command Prompt:
echo          dir "%LocalAppData%\Programs\Python\Python3*\python.exe" /s /b
echo      On your PC, Python may already be here:
echo          %LocalAppData%\Programs\Python\Python312\python.exe
echo      Test it directly:
echo          "%LocalAppData%\Programs\Python\Python312\python.exe" --version
echo.
echo   4. Add Python to PATH (Windows 10/11):
echo      - Press Win+S, search: environment variables
echo      - Open "Edit the system environment variables"
echo      - Click "Environment Variables..."
echo      - Under "User variables", select "Path" -^> "Edit..."
echo      - Click "New" and add your Python folder, for example:
echo          %LocalAppData%\Programs\Python\Python312\
echo      - Click "New" again and add the Scripts folder, for example:
echo          %LocalAppData%\Programs\Python\Python312\Scripts\
echo      - Click OK on all dialogs
echo.
echo   5. Verify in a NEW Command Prompt:
echo          python --version
echo          pip --version
echo      Both commands should print version info without error.
echo.
echo   6. Return to this project folder and run run.bat again.
echo.
pause
exit /b 1

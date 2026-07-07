@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PY=%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe

echo 正在检查 Flask ^>=3.0.0...
"%PY%" -c "import flask,sys;sys.exit(0 if int(flask.__version__.split('.')[0])>=3 else 1)" 2>nul
if errorlevel 1 (
    echo 未检测到 Flask ^>=3.0.0，正在自动安装...
    "%PY%" -m pip install "flask>=3.0.0"
    if errorlevel 1 (
        echo.
        echo [错误] Flask 安装失败，请确认已安装 Python 且 pip 可用。
        pause
        exit /b 1
    )
    echo Flask ^>=3.0.0 安装完成。
) else (
    echo Flask ^>=3.0.0 已安装。
)

echo.
echo ========================================
echo   AI未来科技规划师 Web版
echo   浏览器打开: http://127.0.0.1:5000
echo   可选: set OPENAI_API_KEY=密钥 启用大模型分析
echo ========================================
echo.

start http://127.0.0.1:5000
"%PY%" main.py
pause

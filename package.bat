@echo off
setlocal EnableExtensions
chcp 65001 >nul
title SleeTV 打包
cd /d "%~dp0"

echo ============================================================
echo   SleeTV 打包 -^> 便携 exe + NSIS 安装包
echo ============================================================
echo.

rem ---------- 检查 SleeTV 是否正在运行（运行中会锁住 target\release\sleetv.exe） ----------
tasklist /nh /fi "imagename eq sleetv.exe" 2>nul | "%SystemRoot%\System32\findstr.exe" /i /c:"sleetv.exe" >nul
if not errorlevel 1 (
  if /i "%~1"=="nopause" (
    echo [提示] 检测到 SleeTV 正在运行，自动结束旧进程以覆盖 exe ...
    taskkill /im sleetv.exe /f >nul 2>nul
    ping -n 2 127.0.0.1 >nul
  ) else (
    echo [提示] 检测到 SleeTV 正在运行，打包需要覆盖 exe，必须先关闭它。
    choice /c YN /m "是否结束正在运行的 SleeTV 并继续打包"
    if errorlevel 2 (
      echo [取消] 请手动关闭 SleeTV 后重新运行本脚本。
      goto :fail
    )
    taskkill /im sleetv.exe /f >nul 2>nul
    ping -n 2 127.0.0.1 >nul
  )
)

rem ---------- 0. 基础工具检查 ----------
if exist "%USERPROFILE%\.cargo\bin\cargo.exe" set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
if defined CARGO_HOME if exist "%CARGO_HOME%\bin\cargo.exe" set "PATH=%CARGO_HOME%\bin;%PATH%"
where cargo >nul 2>nul
if errorlevel 1 (
  echo [错误] 找不到 cargo，请先安装 Rust 工具链（https://rustup.rs）。
  goto :fail
)
where pnpm >nul 2>nul
if errorlevel 1 (
  echo [错误] 找不到 pnpm，请先安装 Node.js 并执行 npm i -g pnpm。
  goto :fail
)

if not exist "node_modules" (
  echo [1/4] 安装前端依赖 pnpm install ...
  call pnpm install
  if errorlevel 1 goto :fail
)

rem ---------- 1. 定位 MSVC 构建环境 vcvars64.bat ----------
rem 可用环境变量 SLEETV_VCVARS 手动指定完整路径。
set "VCVARS="
if defined SLEETV_VCVARS if exist "%SLEETV_VCVARS%" set "VCVARS=%SLEETV_VCVARS%"

rem 本机已验证可用的 Build Tools 2022（含 lib\x64\msvcrt.lib 等 CRT 库）
if not defined VCVARS if exist "D:\apps\vsBuildTools2022\VC\Auxiliary\Build\vcvars64.bat" set "VCVARS=D:\apps\vsBuildTools2022\VC\Auxiliary\Build\vcvars64.bat"

rem 标准 VS 安装位置
for %%d in (
  "%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools"
  "%ProgramFiles%\Microsoft Visual Studio\2022\BuildTools"
  "%ProgramFiles%\Microsoft Visual Studio\2022\Community"
  "%ProgramFiles%\Microsoft Visual Studio\2022\Professional"
  "%ProgramFiles%\Microsoft Visual Studio\2022\Enterprise"
) do (
  if not defined VCVARS if exist "%%~d\VC\Auxiliary\Build\vcvars64.bat" set "VCVARS=%%~d\VC\Auxiliary\Build\vcvars64.bat"
)

rem 兜底：用 vswhere 找已安装 C++ 工具链的 VS 实例
if not defined VCVARS (
  set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
  if exist "%VSWHERE%" (
    for /f "usebackq tokens=*" %%i in (`""%VSWHERE%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath"`) do set "VS_INSTALL=%%i"
  )
  if exist "%VS_INSTALL%\VC\Auxiliary\Build\vcvars64.bat" set "VCVARS=%VS_INSTALL%\VC\Auxiliary\Build\vcvars64.bat"
)

if not defined VCVARS (
  echo [错误] 找不到 vcvars64.bat，请安装 Visual Studio Build Tools 的「使用 C++ 的桌面开发」工作负载，
  echo        或设置环境变量 SLEETV_VCVARS 指向 vcvars64.bat 的完整路径。
  goto :fail
)

if exist "%ProgramFiles(x86)%\Microsoft Visual Studio\Installer" set "PATH=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer;%PATH%"
echo [2/4] 加载 MSVC 环境: %VCVARS%
call "%VCVARS%" >nul
if errorlevel 1 (
  echo [错误] vcvars64.bat 执行失败。
  goto :fail
)
rem vcvars 可能改写 PATH，补回 cargo / pnpm
if exist "%USERPROFILE%\.cargo\bin\cargo.exe" set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
if defined CARGO_HOME if exist "%CARGO_HOME%\bin\cargo.exe" set "PATH=%CARGO_HOME%\bin;%PATH%"
if exist "%APPDATA%\npm" set "PATH=%APPDATA%\npm;%PATH%"

rem ---------- 2. 构建前端 + Rust release + NSIS 安装包 ----------
echo [3/4] 开始构建（前端 pnpm build + cargo release + NSIS，耗时数分钟）...
echo.
call pnpm tauri build
if errorlevel 1 (
  echo.
  echo [错误] pnpm tauri build 失败，请查看上方日志。
  goto :fail
)

rem ---------- 3. 收集产物到 release\ ----------
echo.
echo [4/4] 收集产物 ...
set "OUT=%~dp0release"
if not exist "%OUT%" mkdir "%OUT%"

set "EXE=src-tauri\target\release\sleetv.exe"
if not exist "%EXE%" (
  echo [错误] 未找到 %EXE%。
  goto :fail
)

set "SETUP_NAME="
for /f "delims=" %%f in ('dir /b /o-d "src-tauri\target\release\bundle\nsis\*setup.exe" 2^>nul') do if not defined SETUP_NAME set "SETUP_NAME=%%f"
if not defined SETUP_NAME (
  echo [错误] 未找到 NSIS 安装包（src-tauri\target\release\bundle\nsis\*setup.exe）。
  goto :fail
)
set "SETUP=src-tauri\target\release\bundle\nsis\%SETUP_NAME%"

copy /y "%EXE%" "%OUT%\sleetv.exe" >nul
if errorlevel 1 goto :fail
copy /y "%SETUP%" "%OUT%\%SETUP_NAME%" >nul
if errorlevel 1 goto :fail

echo.
echo ============================================================
echo   打包完成，产物已复制到:
echo     [便携 exe] %OUT%\sleetv.exe
echo     [安装包]   %OUT%\%SETUP_NAME%
echo ============================================================
echo.
for %%f in ("%OUT%\sleetv.exe") do echo   便携 exe : %%~nxf  ^(%%~zf 字节^)
for %%f in ("%OUT%\%SETUP_NAME%") do echo   安装包   : %%~nxf  ^(%%~zf 字节^)
echo.
if /i not "%~1"=="nopause" pause
exit /b 0

:fail
echo.
echo [失败] 打包中断。
if /i not "%~1"=="nopause" pause
exit /b 1

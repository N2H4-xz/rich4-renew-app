@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0game" || exit /b 1
set "GAME_URL=http://127.0.0.1:4173/"

rem Reuse the running preview so the browser keeps the same save slots.
curl.exe --noproxy "*" --silent --fail --max-time 3 "%GAME_URL%" | findstr.exe /l /c:"rich4.bootFallback" >nul
if not errorlevel 1 (
  if /i "%~1"=="--check" (
    echo 游戏已在 %GAME_URL% 运行
  ) else (
    start "" "%GAME_URL%"
  )
  popd
  exit /b 0
)
if /i "%~1"=="--check" (
  popd
  exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
  echo 缺少依赖，请在 game 文件夹内运行 npm ci。
  goto failed
)
if not exist "public\assets\orig\manifest.json" (
  echo 未找到本地素材，请检查 game\public\assets。
  goto failed
)
echo 游戏将在浏览器打开。游戏期间请保持此窗口开启，结束后按 Ctrl+C 退出。
if exist "dist\index.html" if exist "dist\assets\maps\map-0.json" goto preview
set "RICH4_POLL=1"
node node_modules\vite\bin\vite.js --host 127.0.0.1 --port 4173 --strictPort --open
goto finish
:preview
node node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 4173 --strictPort --open
:finish
if errorlevel 1 goto failed
popd
exit /b 0
:failed
popd
pause
exit /b 1

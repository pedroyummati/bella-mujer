@echo off
setlocal
cd /d "%~dp0"
set "PORT=4286"
set "NODEEXE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1216-84-0_26.1216.84.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if not exist "%NODEEXE%" set "NODEEXE=node"
"%NODEEXE%" -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"
if errorlevel 1 (
 echo Necesitas Node.js 24 o posterior desde https://nodejs.org/
 pause
 exit /b 1
)
curl.exe -fsS http://127.0.0.1:4286/api/catalog >nul 2>nul
if not errorlevel 1 (
 start "" http://127.0.0.1:4286
 exit /b
)
echo Deja abierta esta ventana mientras usas la tienda.
start "" http://127.0.0.1:4286
"%NODEEXE%" server.mjs
pause

@echo off
setlocal
cd /d "%~dp0"
set "NODEEXE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1216-84-0_26.1216.84.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if not exist "%NODEEXE%" set "NODEEXE=node"
"%NODEEXE%" -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"
if errorlevel 1 (
 echo Instala Node.js 24 con npm desde https://nodejs.org/
 exit /b 1
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
 if not exist "..\..\work\package\bin\npm-cli.js" (
  echo Instala Node.js 24 con npm desde https://nodejs.org/
  exit /b 1
 )
 "%NODEEXE%" "..\..\work\package\bin\npm-cli.js" ci --cache "..\..\work\cache" --prefer-offline --no-audit --ignore-scripts
) else (
 call npm.cmd ci --ignore-scripts
)
if errorlevel 1 exit /b 1
"%NODEEXE%" prueba.mjs || exit /b 1
"%NODEEXE%" prueba.mjs --produccion-simulada || exit /b 1
if "%~1"=="--solo-pruebas" exit /b 0
set "PORT=4173"
"%NODEEXE%" server.mjs

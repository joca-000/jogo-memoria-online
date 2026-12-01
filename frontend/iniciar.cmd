@echo off
rem Inicia o frontend React (porta 5173). Pode dar dois cliques neste arquivo.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run dev
pause

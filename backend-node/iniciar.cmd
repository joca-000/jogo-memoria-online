@echo off
rem Inicia o backend Node.js (porta 3001). Pode dar dois cliques neste arquivo.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm start
pause

@echo off
cd /d "%~dp0backend"
title VIKOR Backend - Porta 8000
".venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
if errorlevel 1 echo [ERRO] O backend nao conseguiu iniciar. Veja o texto acima.
echo.
echo Esta janela foi encerrada ou houve um erro no backend.
pause

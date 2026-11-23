@echo off
cd /d "%~dp0frontend"
title VIKOR Frontend - Porta 5173
call npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
if errorlevel 1 echo [ERRO] O frontend nao conseguiu iniciar. Veja o texto acima.
echo.
echo Esta janela foi encerrada ou houve um erro no frontend.
pause

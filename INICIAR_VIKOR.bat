@echo off
setlocal
cd /d "%~dp0"
title VIKOR - Inicializacao e diagnostico
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0INICIAR_VIKOR.ps1"
set "RESULTADO=%ERRORLEVEL%"
echo.
if not "%RESULTADO%"=="0" (
  echo [ATENCAO] O VIKOR nao conseguiu iniciar. Leia o erro acima.
  echo Envie uma foto desta janela se precisar de ajuda.
) else (
  echo [OK] Se abriu no navegador, mantenha os dois servidores ligados.
)
echo.
pause
exit /b %RESULTADO%

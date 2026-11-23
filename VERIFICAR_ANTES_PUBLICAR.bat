@echo off
setlocal
cd /d "%~dp0"
title VIKOR - verificar antes de publicar
set "PYTHON=%~dp0backend\.venv\Scripts\python.exe"
if not exist "%PYTHON%" set "PYTHON=python"
echo ======================================================
echo  Verificacao do projeto VIKOR para GitHub e deploy
echo ======================================================
echo.
echo [1/2] Testes do backend...
pushd backend
"%PYTHON%" -m pytest -q
if errorlevel 1 goto :failbackend
popd
echo.
echo [2/2] Instalando e compilando o frontend...
pushd frontend
call npm install --no-audit --no-fund
if errorlevel 1 goto :failfrontend
call npm run build
if errorlevel 1 goto :failfrontend
popd
echo.
echo [OK] Testes e build concluidos. Pode publicar no GitHub.
pause
exit /b 0
:failbackend
popd
echo [ERRO] Falha nos testes Python. Verifique se as dependencias foram instaladas.
pause
exit /b 1
:failfrontend
popd
echo [ERRO] Falha na instalacao ou compilacao do frontend.
pause
exit /b 1

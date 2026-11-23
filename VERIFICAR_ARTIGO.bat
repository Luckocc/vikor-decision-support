@echo off
setlocal
cd /d "%~dp0"
title VIKOR - Verificacao cientifica
if not exist "backend\.venv\Scripts\python.exe" (
  echo [ATENCAO] Dependencias Python nao instaladas neste diretorio.
  echo Execute INICIAR_VIKOR.bat primeiro para instalar as bibliotecas.
  echo.
  pause
  exit /b 1
)
cd backend
echo.
echo =============================================
echo VIKOR - TESTES E REPRODUCAO DO ARTIGO
 echo =============================================
"%~dp0backend\.venv\Scripts\python.exe" -m pytest -q
if errorlevel 1 goto ERRO
"%~dp0backend\.venv\Scripts\python.exe" -m scripts.verificar_artigo
if errorlevel 1 goto ERRO
echo.
echo [OK] Todas as verificacoes foram aprovadas.
echo Os resultados estao em examples\tang_2026_comparacao_resultados.csv
echo.
pause
exit /b 0
:ERRO
echo.
echo [ERRO] Uma ou mais verificacoes falharam.
pause
exit /b 1

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = $PSScriptRoot
Set-Location -LiteralPath $root

function Check-Page([string]$Url, [string]$Expected = '') {
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
        if ($response.StatusCode -ne 200) { return $false }
        if ($Expected -ne '' -and -not ($response.Content -like "*$Expected*")) { return $false }
        return $true
    } catch { return $false }
}

function Command-Or-Fail([string]$Name, [string]$HowToInstall) {
    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if (-not $cmd) { throw "$Name nao encontrado. $HowToInstall" }
    return $cmd.Source
}

try {
    Write-Host '===========================================' -ForegroundColor Cyan
    Write-Host ' VIKOR - Inicializador corrigido (v3)' -ForegroundColor Cyan
    Write-Host '===========================================' -ForegroundColor Cyan
    Write-Host ''

    $pythonExe = $null
    $pythonPrefix = @()
    if (Get-Command py.exe -ErrorAction SilentlyContinue) {
        $pythonExe = (Get-Command py.exe).Source
        $pythonPrefix = @('-3')
    } elseif (Get-Command python.exe -ErrorAction SilentlyContinue) {
        $pythonExe = (Get-Command python.exe).Source
    } else {
        throw 'Python nao encontrado. Instale Python 3.10+ em https://www.python.org/downloads/ e abra este arquivo novamente.'
    }
    $pythonVersion = ((& $pythonExe @pythonPrefix --version 2>&1) | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $pythonVersion -notmatch '^Python\s+(\d+)\.(\d+)(?:\.\d+)?') {
        throw ('O Python nao iniciou corretamente: ' + $pythonVersion)
    }
    $pythonMajor = [int]$Matches[1]
    $pythonMinor = [int]$Matches[2]
    if ($pythonMajor -lt 3 -or ($pythonMajor -eq 3 -and $pythonMinor -lt 10)) {
        throw "$pythonVersion e antigo. Necessario Python 3.10 ou superior."
    }
    Write-Host "[OK] Python $pythonVersion encontrado" -ForegroundColor Green

    $nodeExe = Command-Or-Fail 'node.exe' 'Instale Node.js LTS em https://nodejs.org/'
    $npmExe = Command-Or-Fail 'npm.cmd' 'Instale Node.js LTS em https://nodejs.org/'
    $nodeVersion = ((& $nodeExe --version) | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v(\d+)') { throw 'Node.js instalado, mas nao funciona corretamente.' }
    if ([int]$Matches[1] -lt 18) { throw "Node.js $nodeVersion e antigo. Atualize para a versao LTS." }
    Write-Host "[OK] Node.js $nodeVersion encontrado" -ForegroundColor Green

    $venvPython = Join-Path $root 'backend\.venv\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $venvPython)) {
        Write-Host '[1/4] Criando ambiente Python (primeira execucao)...'
        & $pythonExe @pythonPrefix -m venv (Join-Path $root 'backend\.venv')
        if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar ambiente virtual Python. Verifique se o Python foi instalado com suporte a venv.' }
    } else { Write-Host '[1/4] Ambiente Python encontrado.' }

    $pipMarker = Join-Path $root 'backend\.venv\.deps_installed'
    if (-not (Test-Path -LiteralPath $pipMarker)) {
        Write-Host '[2/4] Instalando bibliotecas Python. A primeira instalacao requer internet...'
        & $venvPython -m pip install -r (Join-Path $root 'backend\requirements.txt')
        if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar dependencias Python (pip). Verifique internet e mensagem acima.' }
        Set-Content -LiteralPath $pipMarker -Value 'instalado' -Encoding Ascii
    } else { Write-Host '[2/4] Bibliotecas Python ja instaladas.' }

    $viteFile = Join-Path $root 'frontend\node_modules\vite\bin\vite.js'
    if (-not (Test-Path -LiteralPath $viteFile)) {
        Write-Host '[3/4] Instalando bibliotecas React. A primeira instalacao requer internet...'
        Push-Location (Join-Path $root 'frontend')
        try {
            & $npmExe install --no-audit --no-fund
            $npmExitCode = $LASTEXITCODE
        } finally { Pop-Location }
        if ($npmExitCode -ne 0 -or -not (Test-Path -LiteralPath $viteFile)) {
            throw 'Falha ao instalar dependencias React (npm). Verifique internet e mensagem acima.'
        }
    } else { Write-Host '[3/4] Bibliotecas React ja instaladas.' }

    Write-Host '[4/4] Verificando e iniciando servidores...'
    $backendURL = 'http://127.0.0.1:8000/api/health'
    $frontendURL = 'http://127.0.0.1:5173/'
    if (-not (Check-Page $backendURL '"status":"ok"')) {
        Write-Host 'Iniciando backend na porta 8000...'
        Start-Process -FilePath (Join-Path $root 'RODAR_BACKEND.bat') -WorkingDirectory $root | Out-Null
    }
    if (-not (Check-Page $frontendURL 'VIKOR Decision Support')) {
        Write-Host 'Iniciando frontend na porta 5173...'
        Start-Process -FilePath (Join-Path $root 'RODAR_FRONTEND.bat') -WorkingDirectory $root | Out-Null
    }

    # Aguarda os dois servidores responderem antes de abrir o navegador.
    $ready = $false
    for ($i = 0; $i -lt 45; $i++) {
        $apiUp = Check-Page $backendURL '"status":"ok"'
        $webUp = Check-Page $frontendURL 'VIKOR Decision Support'
        if ($apiUp -and $webUp) { $ready = $true; break }
        Start-Sleep -Seconds 1
    }
    Write-Host ''
    if (-not $ready) {
        Write-Host "Backend responde: $apiUp | Frontend responde: $webUp" -ForegroundColor Yellow
        throw 'Os servidores nao ficaram disponiveis. Veja as janelas VIKOR Backend e VIKOR Frontend para localizar o erro. Uma porta pode estar ocupada.'
    }
    Write-Host '[OK] Os dois servidores estao funcionando.' -ForegroundColor Green
    Write-Host 'Abrindo http://127.0.0.1:5173/'
    Start-Process $frontendURL
    Write-Host 'Deixe as janelas dos servidores abertas enquanto usa o sistema.'
    exit 0
} catch {
    Write-Host ''
    Write-Host ('[ERRO] ' + $_.Exception.Message) -ForegroundColor Red
    Write-Host 'Se nao conseguir resolver, envie uma foto DESTA janela e das janelas VIKOR.' -ForegroundColor Yellow
    exit 1
}

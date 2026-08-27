#Requires -Version 5.1
# setup.ps1 - instala dependencias e abre a aplicacao com a localizacao fixada.
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

# Usamos o Chrome ja instalado (channel: chrome). Nao precisamos baixar os
# navegadores empacotados do Playwright (~300 MB).
$env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = '1'

Write-Host '==> Instalando dependencias (playwright)...' -ForegroundColor Cyan
npm install

# Opcional: para usar o Chromium empacotado do Playwright em vez do Chrome instalado,
# comente a linha PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD acima, rode o comando abaixo:
#   npx playwright install chromium

Write-Host '==> Inicializando navegador com geolocalizacao fixada...' -ForegroundColor Cyan
node .\posicionar.js --verificar

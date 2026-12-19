# Rigenera il sito, salva le modifiche e lo pubblica su GitHub Pages (ramo gh-pages = cartella pubblico).
# Uso: powershell -ExecutionPolicy Bypass -File strumenti\pubblica.ps1 "messaggio"
param([string]$Messaggio = "Aggiornamento del sito")
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
node strumenti/genera.js
if ($LASTEXITCODE -ne 0) { throw "genera.js non riuscito" }
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { git commit -q -m "$Messaggio`n`nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" }
git push -q origin main
if ($LASTEXITCODE -ne 0) { throw "invio del ramo main non riuscito: sito NON pubblicato" }
git subtree split --prefix pubblico -b gh-pages-nuovo | Out-Null
git push -q -f origin gh-pages-nuovo:gh-pages
$esito = $LASTEXITCODE
git branch -D gh-pages-nuovo | Out-Null
if ($esito -ne 0) { throw "invio di gh-pages non riuscito: sito NON pubblicato, riprova" }
Write-Host "Pubblicato: https://pennywise0015.github.io/UO-Awakening/ (online in 1-2 minuti)"

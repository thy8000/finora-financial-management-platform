param(
  [Parameter(Mandatory = $true)]
  [string]$File,
  [string]$DatabaseUrl = $env:DATABASE_URL
)

$ErrorActionPreference = "Stop"

if (-not $DatabaseUrl) {
  throw "Defina DATABASE_URL ou passe -DatabaseUrl 'postgresql://...'."
}

if (-not (Test-Path $File)) {
  throw "Arquivo de backup não encontrado: $File"
}

$pgRestore = Get-Command pg_restore -ErrorAction SilentlyContinue

if (-not $pgRestore) {
  throw "pg_restore não encontrado no PATH."
}

Write-Host "Restaurando $File em $DatabaseUrl"
Write-Host "ATENÇÃO: --clean remove objetos existentes no banco de destino."
& $pgRestore.Source --clean --if-exists --no-owner --dbname $DatabaseUrl $File

if ($LASTEXITCODE -ne 0) {
  throw "Falha ao restaurar backup (exit code $LASTEXITCODE)."
}

Write-Host "Restauração concluída."

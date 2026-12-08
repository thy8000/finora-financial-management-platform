param(
  [string]$DatabaseUrl = $env:DATABASE_URL,
  [string]$OutputDir = ".\backups"
)

$ErrorActionPreference = "Stop"

if (-not $DatabaseUrl) {
  throw "Defina DATABASE_URL ou passe -DatabaseUrl 'postgresql://...'."
}

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue

if (-not $pgDump) {
  throw "pg_dump não encontrado no PATH. Adicione a pasta bin do PostgreSQL."
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$file = Join-Path $OutputDir "finora-$timestamp.dump"

& $pgDump.Source --format=custom --no-owner --file $file $DatabaseUrl

if ($LASTEXITCODE -ne 0) {
  throw "Falha ao gerar backup (exit code $LASTEXITCODE)."
}

Write-Host "Backup criado: $file"

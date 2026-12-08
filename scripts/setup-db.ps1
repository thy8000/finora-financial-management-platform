param(
  [string]$PgHost = "localhost",
  [int]$Port = 5432,
  [string]$SuperUser = "postgres"
)

$ErrorActionPreference = "Stop"

$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql) {
  throw "psql não encontrado no PATH. Adicione a pasta bin do PostgreSQL ou execute o setup-db.sql manualmente."
}

Write-Host "Criando o banco finora_dev em ${PgHost}:${Port}..."
& $psql.Source -U $SuperUser -h $PgHost -p $Port -f (Join-Path $PSScriptRoot "setup-db.sql")

if ($LASTEXITCODE -ne 0) {
  throw "Falha ao executar o setup do banco (exit code $LASTEXITCODE)."
}

Write-Host "Banco finora_dev criado/atualizado com sucesso."

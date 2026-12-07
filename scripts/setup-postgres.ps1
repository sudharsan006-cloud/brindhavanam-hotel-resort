# Brindhavanam Hotel & Resort — Local PostgreSQL 17 Setup & Start Script
$ErrorActionPreference = "Stop"

$PgRoot = Join-Path $env:LOCALAPPDATA "BrindhavanamPG17\pgsql"
$PgBin = Join-Path $PgRoot "bin"
$DataDir = Join-Path $env:LOCALAPPDATA "BrindhavanamPG17\data"
$LogFile = Join-Path $env:LOCALAPPDATA "BrindhavanamPG17\postgres.log"

if (-not (Test-Path (Join-Path $PgBin "postgres.exe"))) {
  throw "PostgreSQL binaries not found at $PgBin"
}

if (-not (Test-Path (Join-Path $DataDir "PG_VERSION"))) {
  Write-Host "Initializing PostgreSQL 17 cluster at $DataDir ..."
  & (Join-Path $PgBin "initdb.exe") -D $DataDir -U postgres -E UTF8 --auth=trust
}

$statusOutput = & (Join-Path $PgBin "pg_ctl.exe") -D $DataDir status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host "Starting PostgreSQL 17 server on localhost:5432 ..."
  & (Join-Path $PgBin "pg_ctl.exe") -D $DataDir -l $LogFile -o "-p 5432" start
} else {
  Write-Host "PostgreSQL 17 is already running."
}

& (Join-Path $PgBin "psql.exe") -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"
$dbExists = & (Join-Path $PgBin "psql.exe") -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='brindhavanam';"
if ("$dbExists".Trim() -ne "1") {
  Write-Host "Creating database 'brindhavanam' ..."
  & (Join-Path $PgBin "createdb.exe") -h 127.0.0.1 -p 5432 -U postgres brindhavanam
}

Write-Host "PostgreSQL 17 is ready at postgresql://postgres:postgres@localhost:5432/brindhavanam"

#!/usr/bin/env sh
set -eu

PGHOST="${POSTGRES_HOST:-localhost}"
PGPORT="${POSTGRES_PORT:-5432}"
PGUSER="${POSTGRES_USER:-postgres}"

psql -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" \
  -f "$(dirname "$0")/setup-db.sql"

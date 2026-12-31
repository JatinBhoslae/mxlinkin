#!/usr/bin/env bash

# Database backup script for LinkedIn Clone.
# Usage: ./scripts/backup-db.sh [backup-dir]

set -Eeuo pipefail

BACKUP_DIR="${1:-.backups}"
BACKUP_PREFIX="${BACKUP_PREFIX:-linkedin_backup}"
BACKUP_KEEP_COUNT="${BACKUP_KEEP_COUNT:-7}"
TIMESTAMP="$(date -u +"%Y%m%d_%H%M%S")"
BACKUP_FILE="$BACKUP_DIR/${BACKUP_PREFIX}_${TIMESTAMP}.dump"
CHECKSUM_FILE="$BACKUP_FILE.sha256"

mkdir -p "$BACKUP_DIR"

if [ -f .env.local ]; then
  set -a
  source .env.local
  set +a
elif [ -f .env ]; then
  set -a
  source .env
  set +a
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "Error: DATABASE_URL environment variable not set"
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "Error: pg_dump is required but was not found"
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required for DATABASE_URL parsing"
  exit 1
fi

DB_PARSED="$(python3 - "$DATABASE_URL" <<'PY'
import sys
from urllib.parse import urlparse, unquote

url = sys.argv[1]
parsed = urlparse(url)

if parsed.scheme not in ("postgres", "postgresql"):
    raise SystemExit("Invalid DATABASE_URL scheme. Expected postgres:// or postgresql://")

username = unquote(parsed.username or "")
password = unquote(parsed.password or "")
host = parsed.hostname or "localhost"
port = str(parsed.port or 5432)
dbname = (parsed.path or "").lstrip("/")

if not dbname:
    raise SystemExit("Invalid DATABASE_URL: missing database name")

print(username)
print(password)
print(host)
print(port)
print(dbname)
PY
)"

IFS=$'\n' read -r DB_USER DB_PASSWORD DB_HOST DB_PORT DB_NAME <<EOF
$DB_PARSED
EOF

if [ -z "$DB_USER" ]; then
  echo "Error: DATABASE_URL must contain a username"
  exit 1
fi

echo "Starting database backup to $BACKUP_FILE ..."

if [ -n "$DB_PASSWORD" ]; then
  PGPASSWORD="$DB_PASSWORD" pg_dump \
    --host="$DB_HOST" \
    --port="$DB_PORT" \
    --username="$DB_USER" \
    --format=custom \
    --no-owner \
    --no-privileges \
    --file="$BACKUP_FILE" \
    "$DB_NAME"
else
  pg_dump \
    --host="$DB_HOST" \
    --port="$DB_PORT" \
    --username="$DB_USER" \
    --format=custom \
    --no-owner \
    --no-privileges \
    --file="$BACKUP_FILE" \
    "$DB_NAME"
fi

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$BACKUP_FILE" > "$CHECKSUM_FILE"
else
  shasum -a 256 "$BACKUP_FILE" > "$CHECKSUM_FILE"
fi

FILE_SIZE="$(du -h "$BACKUP_FILE" | cut -f1)"
echo "✓ Backup completed: $BACKUP_FILE ($FILE_SIZE)"
echo "✓ Checksum written: $CHECKSUM_FILE"

echo "Cleaning up old backups (keeping last $BACKUP_KEEP_COUNT)..."
shopt -s nullglob
BACKUPS=("$BACKUP_DIR"/${BACKUP_PREFIX}_*.dump)

if [ "${#BACKUPS[@]}" -gt "$BACKUP_KEEP_COUNT" ]; then
  SORTED_BACKUPS="$(ls -1t "${BACKUPS[@]}")"
  index=0
  while IFS= read -r old_backup; do
    index=$((index + 1))
    if [ "$index" -le "$BACKUP_KEEP_COUNT" ]; then
      continue
    fi
    rm -f "$old_backup" "$old_backup.sha256"
  done <<EOF
$SORTED_BACKUPS
EOF
fi

echo "✓ Backup script completed successfully"
echo "Restore with: pg_restore --clean --if-exists --no-owner --no-privileges -d <target_db> $BACKUP_FILE"

#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
FILENAME="apnaspace_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is required" >&2
  exit 1
fi

echo "Creating PostgreSQL backup: ${BACKUP_DIR}/${FILENAME}"
pg_dump "$DATABASE_URL" --no-owner --no-acl | gzip > "${BACKUP_DIR}/${FILENAME}"

if [ -n "${S3_BACKUP_BUCKET:-}" ] && command -v aws >/dev/null 2>&1; then
  echo "Uploading backup to s3://${S3_BACKUP_BUCKET}/db-backups/${FILENAME}"
  aws s3 cp "${BACKUP_DIR}/${FILENAME}" "s3://${S3_BACKUP_BUCKET}/db-backups/${FILENAME}"
fi

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -name "apnaspace_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete
echo "Backup complete."

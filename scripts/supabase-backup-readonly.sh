#!/usr/bin/env bash
# ==============================================================================
# JAMIA HASSAN BIN SABIT — READ-ONLY SUPABASE BACKUP COMMAND REFERENCE
# ==============================================================================
# IMPORTANT:
#   - Strictly READ-ONLY export commands. Contains zero DDL/DML mutations.
#   - Never store DB passwords or service_role keys inside this file or Git.
#   - Provide SUPABASE_PROJECT_REF and SUPABASE_DB_URL in your shell environment
#     only at execution time in an authorized operator terminal.
# ==============================================================================
set -euo pipefail

BACKUP_DATE="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="${1:-./backups/supabase_${BACKUP_DATE}}"
mkdir -p "${OUT_DIR}"

echo "Target read-only Supabase backup directory: ${OUT_DIR}"

if ! command -v supabase >/dev/null 2>&1; then
  echo "ERROR: Supabase CLI is not installed in this environment."
  echo "Install via: https://supabase.com/docs/guides/local-development/cli/getting-started"
  exit 1
fi

if [[ -z "${SUPABASE_PROJECT_REF:-}" ]]; then
  echo "ERROR: Set SUPABASE_PROJECT_REF before running (e.g., export SUPABASE_PROJECT_REF='<project-ref>')."
  exit 1
fi

# 1. Link project (read-only metadata setup; requires `supabase login` session)
supabase link --project-ref "${SUPABASE_PROJECT_REF}"

# 2. Public & custom schema DDL backup (read-only)
supabase db dump --linked -f "${OUT_DIR}/01_schema.sql"

# 3. Roles & grants backup (read-only)
supabase db dump --linked --role-only -f "${OUT_DIR}/02_roles.sql"

# 4. Public application data dump (read-only)
supabase db dump --linked --data-only -f "${OUT_DIR}/03_public_data.sql"

# 5. Auth users/identities & Storage metadata dump (requires pg_dump + read-only DB URI)
if command -v pg_dump >/dev/null 2>&1 && [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  pg_dump "${SUPABASE_DB_URL}" --schema=auth --data-only --no-owner --no-privileges \
    -f "${OUT_DIR}/04_auth_users_and_identities_data.sql"
  pg_dump "${SUPABASE_DB_URL}" --schema=storage --schema-only --no-owner --no-privileges \
    -f "${OUT_DIR}/05_storage_metadata_schema.sql"
  pg_dump "${SUPABASE_DB_URL}" --schema=storage --data-only --no-owner --no-privileges \
    -f "${OUT_DIR}/06_storage_buckets_and_objects_data.sql"
else
  echo "NOTICE: Set SUPABASE_DB_URL and install pg_dump to capture auth & storage metadata dumps."
fi

# 6. Checksums for all generated SQL dump files
(cd "${OUT_DIR}" && sha256sum *.sql > SHA256SUMS.txt)
echo "Supabase read-only backup complete. Verify SHA256SUMS.txt before storing offline."

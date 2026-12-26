#!/bin/sh
# Démarre Texi-Man en production : applique le schéma, puis lance Next.js.
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL est obligatoire. Voir .env.example." >&2
  exit 1
fi

echo "Application du schéma PostgreSQL..."
npx drizzle-kit push --force

echo "Démarrage de Texi-Man sur 0.0.0.0:${PORT:-3000}"
exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"

#!/bin/bash
# Switch to hosted Supabase (production)
# Restores .env.local from .env.hosted backup
set -e
if [ ! -f .env.hosted ]; then
  echo "No .env.hosted found — cannot switch"
  exit 1
fi
cp .env.hosted .env.local
echo "✓ Switched to HOSTED Supabase (.env.local restored from .env.hosted)"
cat .env.local | sed 's/=.*/=***hidden***/'

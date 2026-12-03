#!/bin/bash
# Switch to local Supabase (after `npx supabase start`)
# Usage: LOCAL_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... ./scripts/use-local-env.sh
# Or set the key in .env.local.local.example
# Never runs `npx supabase status` — instant, no hang
set -e

if [ ! -f .env.hosted ]; then
  echo "Backing up current .env.local to .env.hosted"
  cp .env.local .env.hosted
fi

LOCAL_URL="http://127.0.0.1:54321"
PUBLISHABLE_KEY=""

# 1) Prefer environment variable supplied for this shell only
if [ -n "${LOCAL_SUPABASE_PUBLISHABLE_KEY:-}" ]; then
  PUBLISHABLE_KEY="$LOCAL_SUPABASE_PUBLISHABLE_KEY"
fi

# 2) Fallback: read from .env.local.local.example if env var not set
if [ -z "$PUBLISHABLE_KEY" ] && [ -f .env.local.local.example ]; then
  # Extract NEXT_PUBLIC_SUPABASE_ANON_KEY value, trim quotes/spaces
  FILE_KEY=$(grep -E "^NEXT_PUBLIC_SUPABASE_ANON_KEY=" .env.local.local.example | cut -d= -f2- | tr -d '"' | tr -d "'" | xargs 2>/dev/null || true)
  # Ignore placeholder values
  if [ -n "$FILE_KEY" ] && [ "$FILE_KEY" != "[LOCAL_ANON_KEY_FROM_SUPABASE_STATUS]" ] && [ "$FILE_KEY" != "[LOCAL_PUBLISHABLE_KEY]" ] && [ "$FILE_KEY" != "sb_publishable_..." ] && [ "$FILE_KEY" != "" ]; then
    # Also ignore if it still looks like a placeholder containing brackets
    if ! echo "$FILE_KEY" | grep -q "^\[.*\]$"; then
      PUBLISHABLE_KEY="$FILE_KEY"
    fi
  fi
fi

if [ -z "$PUBLISHABLE_KEY" ]; then
  echo "Please set LOCAL_SUPABASE_PUBLISHABLE_KEY in your shell or .env.local.local.example"
  echo "Example: LOCAL_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... ./scripts/use-local-env.sh"
  echo "Get the key from: npx supabase status (look for Publishable key) — do not use Secret key"
  exit 1
fi

# Validate: never allow secret/service key into NEXT_PUBLIC
if echo "$PUBLISHABLE_KEY" | grep -qi "sb_secret"; then
  echo "Error: Refusing to write sb_secret_* to NEXT_PUBLIC_SUPABASE_ANON_KEY (use Publishable key, not Secret)"
  exit 1
fi
if echo "$PUBLISHABLE_KEY" | grep -qi "service_role"; then
  echo "Error: Refusing to write service_role key to NEXT_PUBLIC_SUPABASE_ANON_KEY"
  exit 1
fi

# Basic sanity: publishable should be sb_publishable_... or eyJ... (old JWT)
if ! echo "$PUBLISHABLE_KEY" | grep -qE "^sb_publishable_|^eyJ"; then
  echo "Warning: key does not look like a publishable anon key (expected sb_publishable_... or eyJ...)"
  # Still allow but warn — user may have custom
fi

cat > .env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$LOCAL_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$PUBLISHABLE_KEY
EOF

echo "✓ Switched to LOCAL Supabase (.env.local now points to $LOCAL_URL)"
cat .env.local | sed 's/=.*/=***hidden***/'
echo "Sign in with Google at http://localhost:3000/login (see supabase/README.md → Local Development — Google sign-in)"

#!/usr/bin/env bash
# Pulls the latest code from GitHub and rebuilds. Run as root:
#   bash /opt/theloomproject/app/deploy/update.sh
set -euo pipefail
APP=/opt/theloomproject/app
# The store build may rewrite this file; drop such edits so the download never stops on them.
sudo -u theloomproject -H git -C "$APP" checkout -- apps/storefront/tsconfig.json 2>/dev/null || true
sudo -u theloomproject -H git -C "$APP" pull --ff-only
# The shop (Medusa 2.22+) needs Node.js 22.22 or newer: update Node.js if it's older.
NODE_V=$(node -p 'process.versions.node' 2>/dev/null || echo 0.0.0)
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=22)?0:1)' 2>/dev/null; then
  echo "Updating Node.js ($NODE_V is older than 22.22)…"
  if [ ! -f /etc/apt/sources.list.d/nodesource.list ] && [ ! -f /etc/apt/sources.list.d/nodesource.sources ]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource_setup.sh && bash /tmp/nodesource_setup.sh
  fi
  apt-get update -qq && apt-get install -y -qq nodejs
  echo "Node.js is now $(node -v)."
fi
bash "$APP/deploy/build.sh"

#!/usr/bin/env bash
# Builds and (re)starts The Loom Project backend, worker and storefront. Run as root.
# Called by setup-vps.sh, update.sh and go-live.sh.
#
# This server also runs other stores (Stancil, The 64 Squares). The Loom Project has its own
# ports (API 9300, worker 9301, website 8300), database, Redis number and services, and builds
# run inside a memory limit (BUILD_MEM_MAX) so even a runaway build can never take the other
# stores' memory.
set -euo pipefail

BASE=/opt/theloomproject
APP="$BASE/app"
APP_USER=theloomproject
DB_NAME=theloomproject
BACKEND_PORT=9300
STORE_PORT=8300
STORE_DOMAIN="${STORE_DOMAIN:-staging.theloomproject.in}"
API_DOMAIN="${API_DOMAIN:-api-staging.theloomproject.in}"
SERVER="$APP/apps/backend/.medusa/server"
BUILD_MEM_MAX="${BUILD_MEM_MAX:-3000M}"
# Set by go-live.sh once the store runs on the real domain.
[ -f "$BASE/domains.env" ] && . "$BASE/domains.env"

# Runs a command as the app user inside the memory limit, at slightly lower CPU priority.
as_app() {
  systemd-run --quiet --scope --collect -p MemoryMax="$BUILD_MEM_MAX" \
    nice -n 5 sudo -u "$APP_USER" -H env NODE_OPTIONS=--max-old-space-size=2048 "$@"
}

echo "-> Installing packages"
installed=no
for attempt in 1 2 3; do
  if (cd "$APP" && as_app npm ci --no-audit --no-fund --loglevel=error); then
    installed=yes
    break
  fi
  echo "Package install failed (attempt $attempt). Clearing the download cache and retrying..."
  sudo -u "$APP_USER" -H npm cache clean --force >/dev/null 2>&1 || true
  rm -rf "$APP/node_modules" "$APP"/apps/*/node_modules
  sleep 5
done
[ "$installed" = yes ] || { echo "Package install failed 3 times."; exit 1; }

echo "-> Building backend and admin"
(cd "$APP/apps/backend" && as_app npx medusa build)

echo "-> Preparing the production server"
install -m 600 -o "$APP_USER" -g "$APP_USER" "$APP/apps/backend/.env" "$SERVER/.env"
# Website preview (admin → Preview): one random secret shared by the backend and storefront.
PREVIEW_FILE="$BASE/preview.secret"
if [ ! -s "$PREVIEW_FILE" ]; then
  (umask 077 && openssl rand -hex 32 > "$PREVIEW_FILE")
fi
PREVIEW_SECRET=$(tr -d '[:space:]' < "$PREVIEW_FILE")
if ! grep -q '^LOOM_PREVIEW_SECRET=' "$SERVER/.env"; then
  printf '\nLOOM_PREVIEW_SECRET=%s\n' "$PREVIEW_SECRET" >> "$SERVER/.env"
fi
# No separate install here: the built server lives inside the repo, so it uses the packages
# already installed above from package-lock.json.
rm -rf "$SERVER/node_modules"
# Uploaded images live outside the build folder so rebuilds keep them.
rm -rf "$SERVER/static"
ln -s "$BASE/uploads" "$SERVER/static"

echo "-> Updating the database (the first time: the sample catalogue, regions and pages)"
(cd "$SERVER" && as_app npx medusa db:migrate)

echo "-> Starting backend and worker"
systemctl restart theloomproject-backend theloomproject-worker
for _ in $(seq 1 60); do
  curl -sf "http://localhost:$BACKEND_PORT/health" >/dev/null && break
  sleep 3
done
curl -sf "http://localhost:$BACKEND_PORT/health" >/dev/null || {
  echo "Backend did not start. See: journalctl -u theloomproject-backend -n 100"
  exit 1
}
# The nightly backup runs a copy of deploy/backup.sh: keep it current.
install -m 755 "$APP/deploy/backup.sh" /usr/local/bin/theloomproject-backup

echo "-> Building storefront"
KEY=$(cd / && sudo -u postgres psql -d "$DB_NAME" -Atc \
  "select token from api_key where type = 'publishable' and title = 'The Loom Project Storefront' and deleted_at is null order by created_at limit 1")
[ -n "$KEY" ] || { echo "No publishable key found in the database."; exit 1; }
cat > "$APP/apps/storefront/.env.local" <<EOF
MEDUSA_BACKEND_URL=http://localhost:$BACKEND_PORT
NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$KEY
NEXT_PUBLIC_MEDUSA_PUBLIC_URL=https://$API_DOMAIN
NEXT_PUBLIC_SITE_URL=https://$STORE_DOMAIN
LOOM_PREVIEW_SECRET=$PREVIEW_SECRET
EOF
chown "$APP_USER:$APP_USER" "$APP/apps/storefront/.env.local"
chmod 600 "$APP/apps/storefront/.env.local"
# Build into .next-new first; the running store keeps using .next until this succeeds.
SF="$APP/apps/storefront"
rm -rf "$SF/.next-new"
# Type files left by the previous build describe the old pages and would fail the type check;
# the running site doesn't use them.
rm -rf "$SF/.next/types" "$SF/.next/dev" "$SF/.next-old/types"
if ! (cd "$SF" && as_app env NEXT_DIST_DIR=.next-new npx next build); then
  rm -rf "$SF/.next-new"
  echo "Storefront build failed. The website was left as it was (nothing changed for customers)."
  exit 1
fi
rm -rf "$SF/.next-old"
[ -d "$SF/.next" ] && mv "$SF/.next" "$SF/.next-old"
mv "$SF/.next-new" "$SF/.next"

# The service files change now and then: keep them current.
changed=no
for unit in "$APP"/deploy/systemd/theloomproject-*.service; do
  if ! cmp -s "$unit" "/etc/systemd/system/$(basename "$unit")"; then
    install -m 644 "$unit" /etc/systemd/system/
    changed=yes
  fi
done
if [ "$changed" = yes ]; then systemctl daemon-reload; fi
systemctl restart theloomproject-storefront
for _ in $(seq 1 30); do
  curl -sf -o /dev/null "http://localhost:$STORE_PORT/" && break
  sleep 2
done
echo "-> Done. Store on :$STORE_PORT (https://$STORE_DOMAIN), API on :$BACKEND_PORT (https://$API_DOMAIN/app)"

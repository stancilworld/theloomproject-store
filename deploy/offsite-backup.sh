#!/usr/bin/env bash
# Sets up encrypted off-site copies of the nightly backups. Run once, as root:
#   bash /opt/theloomproject/app/deploy/offsite-backup.sh
#
# Uses rclone. The easiest place is Backblaze B2 (10 GB free): make an account at
# backblaze.com, create a private bucket, then App Keys -> Add a New Application Key for that
# bucket. This script asks for the bucket name, the keyID and the applicationKey.
# Any other storage rclone supports works too (choose "other").
#
# Everything is encrypted before it leaves the server, with a password this script makes and
# shows ONCE. Save it somewhere safe off this server (a password manager): without it the
# off-site backups can't be opened.
#
# To restore from the off-site copy (on a new server with rclone set up the same way):
#   rclone ls loom-offsite:                       # list the backups
#   rclone copy loom-offsite:db-2026-11-15.dump /tmp/restore/
#   sudo -u postgres pg_restore --clean --if-exists -d theloomproject /tmp/restore/db-2026-11-15.dump
#   rclone copy loom-offsite:uploads-2026-11-15.tar.gz /tmp/restore/ && tar -xzf /tmp/restore/uploads-2026-11-15.tar.gz -C /opt/theloomproject
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }

if ! command -v rclone >/dev/null; then
  echo "Installing rclone…"
  apt-get update -qq && apt-get install -y -qq rclone unzip curl
fi

if rclone listremotes | grep -qx "loom-offsite:"; then
  echo "Off-site backups are already set up (remote loom-offsite)."
  echo "To start again: rclone config delete loom-offsite; rclone config delete loom-cloud; then run this again."
  exit 0
fi

echo
echo "Where should the backups go?"
echo "  1) Backblaze B2 (recommended, 10 GB free)"
echo "  2) Other (Google Drive, Amazon S3, Cloudflare R2, … set up with rclone's own questions)"
read -rp "Choose 1 or 2: " WHERE

if [ "$WHERE" = "1" ]; then
  read -rp "Bucket name: " BUCKET
  read -rp "keyID: " KEYID
  read -rsp "applicationKey (hidden): " APPKEY; echo
  rclone config create loom-cloud b2 account "$KEYID" key "$APPKEY" >/dev/null
  TARGET="loom-cloud:$BUCKET/theloomproject"
else
  echo "rclone will now ask its own questions. Name the new remote exactly: loom-cloud"
  rclone config
  rclone listremotes | grep -qx "loom-cloud:" || { echo "No remote called loom-cloud was made. Run this again."; exit 1; }
  read -rp "Folder (or bucket/folder) to keep the backups in, e.g. theloomproject-backups: " FOLDER
  TARGET="loom-cloud:$FOLDER"
fi

PASS=$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-28)
rclone config create loom-offsite crypt remote "$TARGET" password "$(rclone obscure "$PASS")" filename_encryption off directory_name_encryption false >/dev/null

echo
echo "Testing with today's backup…"
/usr/local/bin/theloomproject-backup
if rclone ls loom-offsite: | grep -q "db-$(date +%F).dump"; then
  echo "Off-site backups are working."
else
  echo "The test copy didn't arrive. Check the bucket name and keys, then: rclone config delete loom-offsite; rclone config delete loom-cloud; and run this again."
  exit 1
fi
echo
echo "==========================================================================="
echo " SAVE THIS PASSWORD somewhere safe, away from this server:"
echo
echo "     $PASS"
echo
echo " The off-site backups are encrypted with it. Without it they can't be opened."
echo "==========================================================================="

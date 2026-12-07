#!/usr/bin/env bash
# Nightly backup of The Loom Project database and uploaded images. Keeps 14 days on the server.
# With off-site backups set up (deploy/offsite-backup.sh), each night's files are also copied,
# encrypted, to cloud storage and kept there for 30 days.
set -euo pipefail
DIR=/opt/theloomproject/backups
LOG=/var/log/theloomproject-backup.log
STAMP=$(date +%F)
sudo -u postgres pg_dump -Fc theloomproject > "$DIR/db-$STAMP.dump"
tar -czf "$DIR/uploads-$STAMP.tar.gz" -C /opt/theloomproject uploads
find "$DIR" -type f -mtime +14 -delete

if command -v rclone >/dev/null && rclone listremotes 2>/dev/null | grep -qx "loom-offsite:"; then
  if rclone copy "$DIR/db-$STAMP.dump" loom-offsite: && rclone copy "$DIR/uploads-$STAMP.tar.gz" loom-offsite:; then
    rclone delete loom-offsite: --min-age 30d || true
    echo "$(date '+%F %T') off-site copy OK ($STAMP)" >> "$LOG"
  else
    echo "$(date '+%F %T') off-site copy FAILED ($STAMP)" >> "$LOG"
    exit 1
  fi
else
  echo "$(date '+%F %T') backup done on this server only (off-site copy not set up: bash deploy/offsite-backup.sh)" >> "$LOG"
fi

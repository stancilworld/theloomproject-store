#!/bin/sh
# Starts the website (run by theloomproject-storefront.service from apps/storefront). npm may put
# Next.js in apps/storefront/node_modules or in the shared node_modules, so ask Node where it is.
cd /opt/theloomproject/app/apps/storefront || exit 1
NEXT_BIN=$(/usr/bin/node -p 'require.resolve("next/dist/bin/next")') || exit 1
exec /usr/bin/node "$NEXT_BIN" start -p 8100

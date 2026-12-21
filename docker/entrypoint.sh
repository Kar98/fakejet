#!/bin/sh
# Starts the app. With LITESTREAM_REPLICA_URL set (on Cloud Run), Litestream first restores the database from
# Cloud Storage if this instance doesn't have one, then runs the app and backs up every change.
# Without it (e.g. a local `docker run`), the app runs alone and its data is lost when the container stops.
set -e
if [ -n "$LITESTREAM_REPLICA_URL" ]; then
  exec litestream replicate -config /etc/litestream.yml -restore-if-db-not-exists -exec "node server.js"
fi
exec node server.js

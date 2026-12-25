#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

PORT=8081

# Build website
node build.mjs

# Find an available port
while lsof -tiTCP:"$PORT" -sTCP:LISTEN >/dev/null; do
    PORT=$((PORT + 1))
done

# Open browser
echo "Website: http://localhost:$PORT"
open "http://localhost:$PORT/topics/tech/"

# Start local server
python3 -m http.server "$PORT" --directory dist
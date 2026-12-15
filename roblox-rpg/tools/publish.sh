#!/usr/bin/env bash
# Builds the place (through check.sh) and publishes it to the live test place with the
# Roblox Open Cloud Place Publishing API.
#
# No API key is sent from here: the network proxy adds it. Never put a key, or a
# placeholder for one, in this script or anywhere in the repo.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UNIVERSE_ID=4566514367
PLACE_ID=13069732622
URL="https://apis.roblox.com/universes/v1/$UNIVERSE_ID/places/$PLACE_ID/versions?versionType=Published"

"$ROOT/tools/check.sh"

RBXL="$ROOT/build/place.rbxl"
BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

echo "== Publishing $(wc -c <"$RBXL") bytes to place $PLACE_ID"
STATUS="$(curl -sS -o "$BODY" -w '%{http_code}' -X POST \
	-H 'Content-Type: application/octet-stream' \
	--data-binary "@$RBXL" \
	"$URL")"

echo "HTTP $STATUS"
cat "$BODY"
echo

if [ "$STATUS" != "200" ]; then
	echo "Publish failed." >&2
	exit 1
fi

VERSION="$(sed -n 's/.*"versionNumber"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' "$BODY")"
if [ -z "$VERSION" ]; then
	echo "Publish returned 200 but no versionNumber." >&2
	exit 1
fi
echo "versionNumber $VERSION"

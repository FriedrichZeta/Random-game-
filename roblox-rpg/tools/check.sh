#!/usr/bin/env bash
# Must pass before every commit: Lune tests, selene lint, Rojo build.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TOOLS="$ROOT/.tools"
cd "$ROOT"

for tool in lune selene rojo; do
	if [ ! -x "$TOOLS/$tool" ]; then
		echo "Missing $TOOLS/$tool. Run tools/install.sh first." >&2
		exit 1
	fi
done

echo "== Lune tests"
"$TOOLS/lune" run tests/run.luau

echo "== Selene"
"$TOOLS/selene" src

echo "== Rojo build"
mkdir -p build
"$TOOLS/rojo" build default.project.json -o build/place.rbxl

# Lighting.Technology can only be set in the project file (scripts can't write it).
# Build an XML copy and make sure Rojo actually wrote it.
"$TOOLS/rojo" build default.project.json -o build/place.rbxlx
if ! grep -q 'name="Technology"' build/place.rbxlx; then
	echo "Lighting.Technology is missing from the built place" >&2
	exit 1
fi
grep -o '<token name="Technology">[0-9]*</token>' build/place.rbxlx

echo "check.sh: all green"

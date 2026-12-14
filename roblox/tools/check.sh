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
"$TOOLS/rojo" build default.project.json -o build/dusk.rbxl

echo "check.sh: all green"

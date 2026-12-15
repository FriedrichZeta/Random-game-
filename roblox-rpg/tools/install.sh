#!/usr/bin/env bash
# Downloads the pinned toolchain into roblox/.tools/ (git-ignored).
# Lune 0.11.2 (tests), Selene 0.28.0 (lint), Rojo 7.7.1 (build).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TOOLS="$ROOT/.tools"
mkdir -p "$TOOLS"

LUNE_VERSION=0.11.2
SELENE_VERSION=0.28.0
ROJO_VERSION=7.7.1

fetch_zip() { # name url
	local name="$1" url="$2" tmp
	tmp="$(mktemp -d)"
	echo "Downloading $name from $url"
	if curl -fsSL -o "$tmp/$name.zip" "$url" && unzip -o -q "$tmp/$name.zip" -d "$tmp/out"; then
		local bin
		bin="$(find "$tmp/out" -type f -name "$name" | head -n 1)"
		if [ -n "$bin" ]; then
			install -m 0755 "$bin" "$TOOLS/$name"
			rm -rf "$tmp"
			return 0
		fi
	fi
	rm -rf "$tmp"
	return 1
}

has_version() { # name version
	[ -x "$TOOLS/$1" ] && "$TOOLS/$1" --version 2>/dev/null | grep -q "$2"
}

if ! has_version lune "$LUNE_VERSION"; then
	fetch_zip lune "https://github.com/lune-org/lune/releases/download/v$LUNE_VERSION/lune-$LUNE_VERSION-linux-x86_64.zip"
fi

if ! has_version selene "$SELENE_VERSION"; then
	fetch_zip selene "https://github.com/Kampfkarren/selene/releases/download/$SELENE_VERSION/selene-$SELENE_VERSION-linux.zip"
fi

if ! has_version rojo "$ROJO_VERSION" && [ -x /root/.cargo/bin/rojo ] \
	&& /root/.cargo/bin/rojo --version 2>/dev/null | grep -q "$ROJO_VERSION"; then
	install -m 0755 /root/.cargo/bin/rojo "$TOOLS/rojo"
fi

if ! has_version rojo "$ROJO_VERSION"; then
	if ! fetch_zip rojo "https://github.com/rojo-rbx/rojo/releases/download/v$ROJO_VERSION/rojo-$ROJO_VERSION-linux-x86_64.zip"; then
		echo "Rojo zip download failed; building with cargo instead"
		cargo install rojo --version "$ROJO_VERSION" --locked --root "$TOOLS/cargo"
		install -m 0755 "$TOOLS/cargo/bin/rojo" "$TOOLS/rojo"
	fi
fi

"$TOOLS/lune" --version
"$TOOLS/selene" --version
"$TOOLS/rojo" --version

#!/usr/bin/env bash
# Uploads every assets/sfx/<name>.mp3 that still has `id = 0` in SoundConfig.luau to Roblox as an Audio asset
# (Open Cloud Assets API), waits for each upload to finish, and writes the new asset id into its line of
# src/shared/Logic/SoundConfig.luau. Sounds that already have an id are skipped, so it is safe to run again
# (for example after a monthly upload limit, or a failed upload).
#
# The asset must be owned by whoever owns the experience, or it won't play there. Set ONE of:
#   ROBLOX_CREATOR_USER_ID   the user that owns the experience
#   ROBLOX_CREATOR_GROUP_ID  the group that owns the experience
#
# The API key needs the asset:read and asset:write permissions. It is read from the ROBLOX_API_KEY environment
# variable when that is set; otherwise no key header is sent and the network proxy is expected to add it (as for
# tools/publish.sh). Never put a key in this script or anywhere in the repo.
#
# Usage (from anywhere):  tools/upload_sfx.sh [--dry-run] [name ...]
#   --dry-run  only lists what would be uploaded
#   name ...   only these sounds (default: all of them)
# Then run tools/check.sh and commit SoundConfig.luau.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG="$ROOT/src/shared/Logic/SoundConfig.luau"
SFX="$ROOT/assets/sfx"
API="${ROBLOX_ASSETS_API:-https://apis.roblox.com/assets/v1}"
POLL_TRIES=30

DRY=0
ONLY=()
for arg in "$@"; do
	case "$arg" in
	--dry-run) DRY=1 ;;
	-*)
		echo "Unknown option $arg" >&2
		exit 2
		;;
	*) ONLY+=("$arg") ;;
	esac
done

for tool in curl jq sed; do
	if ! command -v "$tool" >/dev/null; then
		echo "upload_sfx.sh needs $tool." >&2
		exit 1
	fi
done

if [ -n "${ROBLOX_CREATOR_GROUP_ID:-}" ]; then
	CREATOR="$(jq -cn --arg id "$ROBLOX_CREATOR_GROUP_ID" '{groupId: $id}')"
elif [ -n "${ROBLOX_CREATOR_USER_ID:-}" ]; then
	CREATOR="$(jq -cn --arg id "$ROBLOX_CREATOR_USER_ID" '{userId: $id}')"
elif [ "$DRY" = 1 ]; then
	CREATOR='{}'
else
	echo "Set ROBLOX_CREATOR_USER_ID or ROBLOX_CREATOR_GROUP_ID to the experience's owner." >&2
	exit 1
fi
case "${ROBLOX_CREATOR_GROUP_ID:-}${ROBLOX_CREATOR_USER_ID:-}" in
*[!0-9]*)
	echo "The creator id must be digits only." >&2
	exit 1
	;;
esac

AUTH=()
if [ -n "${ROBLOX_API_KEY:-}" ]; then
	AUTH=(-H "x-api-key: $ROBLOX_API_KEY")
fi

# current id of a sound in SoundConfig.luau (empty when it has no line)
current_id() {
	sed -n "s/^	$1 = { id = \([0-9][0-9]*\),.*/\1/p" "$CONFIG"
}

write_id() {
	local name="$1" id="$2" tmp
	tmp="$(mktemp)"
	sed "s/^	$name = { id = [0-9][0-9]*,/	$name = { id = $id,/" "$CONFIG" >"$tmp"
	if ! grep -q "^	$name = { id = $id," "$tmp"; then
		rm -f "$tmp"
		echo "  could not write the id for $name into SoundConfig.luau" >&2
		return 1
	fi
	cat "$tmp" >"$CONFIG"
	rm -f "$tmp"
}

BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

# POST one file; prints the operation id
start_upload() {
	local name="$1" file="$2" request status
	request="$(jq -cn --arg name "$name" --argjson creator "$CREATOR" '{
		assetType: "Audio",
		displayName: $name,
		description: "Sound effect for the RPG (assets/sfx).",
		creationContext: {creator: $creator}
	}')"
	status="$(curl -sS -o "$BODY" -w '%{http_code}' -X POST "${AUTH[@]}" \
		--form-string "request=$request" \
		-F "fileContent=@$file;type=audio/mpeg" \
		"$API/assets")"
	if [ "$status" != "200" ]; then
		echo "  upload of $name failed: HTTP $status $(head -c 400 "$BODY")" >&2
		return 1
	fi
	jq -r '.operationId // (.path // "" | sub("^operations/"; ""))' "$BODY"
}

# poll an operation until done; prints the asset id
wait_asset() {
	local name="$1" op="$2" status done
	for ((try = 1; try <= POLL_TRIES; try++)); do
		status="$(curl -sS -o "$BODY" -w '%{http_code}' "${AUTH[@]}" "$API/operations/$op")"
		if [ "$status" = "200" ]; then
			done="$(jq -r '.done // false' "$BODY")"
			if [ "$done" = "true" ]; then
				if jq -e '.error' "$BODY" >/dev/null; then
					echo "  $name was refused: $(jq -c '.error' "$BODY" | head -c 400)" >&2
					return 1
				fi
				jq -r '.response.assetId // empty' "$BODY"
				return 0
			fi
		elif [ "$status" != "429" ] && [ "${status:0:1}" != "5" ]; then
			echo "  checking $name failed: HTTP $status $(head -c 400 "$BODY")" >&2
			return 1
		fi
		sleep $((try < 5 ? try : 5))
	done
	echo "  $name is still processing after $POLL_TRIES checks; run this again later." >&2
	return 1
}

uploaded=0
skipped=0
failed=0
for file in "$SFX"/*.mp3; do
	name="$(basename "$file" .mp3)"
	if [ "${#ONLY[@]}" -gt 0 ] && [[ ! " ${ONLY[*]} " =~ " $name " ]]; then
		continue
	fi
	id="$(current_id "$name")"
	if [ -z "$id" ]; then
		echo "$name: no line in SoundConfig.luau, skipped" >&2
		failed=$((failed + 1))
		continue
	fi
	if [ "$id" != "0" ]; then
		echo "$name: already $id"
		skipped=$((skipped + 1))
		continue
	fi
	if [ "$DRY" = 1 ]; then
		echo "$name: would upload $(wc -c <"$file") bytes"
		continue
	fi
	echo "$name: uploading"
	if op="$(start_upload "$name" "$file")" && [ -n "$op" ] && asset="$(wait_asset "$name" "$op")" && [[ "$asset" =~ ^[0-9]+$ ]]; then
		write_id "$name" "$asset"
		echo "  $name = $asset"
		uploaded=$((uploaded + 1))
	else
		echo "  $name: no asset id, left at 0" >&2
		failed=$((failed + 1))
	fi
done

echo "uploaded $uploaded, already had an id $skipped, failed $failed"
if [ "$uploaded" -gt 0 ]; then
	echo "Next: tools/check.sh, then commit src/shared/Logic/SoundConfig.luau."
fi
[ "$failed" = 0 ]

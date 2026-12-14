#!/usr/bin/env python3
"""Uploads tools/sounds/out/*.ogg to Roblox (Open Cloud Assets API) and writes
src/shared/SoundIds.luau.

No API key is sent from here: the network proxy adds it. Never put a key in this
file or anywhere in the repo.

Uploads count against a monthly audio quota. Ids already in out/ids.json are kept
and not uploaded again, so a re-run only retries the files that failed.

Usage (from roblox/): python3 tools/sounds/upload_sounds.py [name ...]
"""

import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
IDS = os.path.join(OUT, "ids.json")
LUAU = os.path.join(HERE, "..", "..", "src", "shared", "SoundIds.luau")
CREATOR_USER_ID = "4511112964"
API = "https://apis.roblox.com/assets/v1"

# file name -> (SoundIds key, description)
FILES = [
    ("pistol_shot", "pistolShot", "Pistol gunshot"),
    ("rifle_shot", "rifleShot", "Assault rifle gunshot"),
    ("reload_pistol", "reloadPistol", "Pistol reload"),
    ("reload_rifle", "reloadRifle", "Rifle reload"),
    ("empty_click", "emptyClick", "Empty magazine click"),
    ("hit_tick", "hitTick", "Hit marker tick"),
    ("hit_head", "hitHead", "Head shot hit marker"),
    ("impact_concrete", "impactConcrete", "Bullet impact on concrete"),
]


def curl(args):
    r = subprocess.run(["curl", "-sS", "-w", "\n%{http_code}"] + args, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("curl failed: " + r.stderr.strip())
    body, _, code = r.stdout.rpartition("\n")
    return int(code), body


def upload(name, desc):
    path = os.path.join(OUT, name + ".ogg")
    req = {
        "assetType": "Audio",
        "displayName": "Dusk " + name.replace("_", " "),
        "description": "Dusk: " + desc,
        "creationContext": {"creator": {"userId": CREATOR_USER_ID}},
    }
    code, body = curl([
        "-X", "POST", API + "/assets",
        "--form-string", "request=" + json.dumps(req),
        "-F", "fileContent=@" + path + ";type=audio/ogg",
    ])
    if code != 200:
        raise RuntimeError(f"upload HTTP {code}: {body}")
    op = json.loads(body)
    op_id = op.get("operationId") or op.get("path", "").split("/")[-1]
    for _ in range(60):
        if op.get("done"):
            break
        time.sleep(2)
        code, body = curl([API + "/operations/" + op_id])
        if code != 200:
            raise RuntimeError(f"poll HTTP {code}: {body}")
        op = json.loads(body)
    if not op.get("done"):
        raise RuntimeError("operation " + op_id + " not done after 120 s")
    resp = op.get("response") or {}
    asset_id = resp.get("assetId")
    if not asset_id:
        raise RuntimeError("no assetId: " + json.dumps(op))
    state = (resp.get("moderationResult") or {}).get("moderationState", "?")
    return str(asset_id), state


def write_luau(ids):
    lines = [
        "--!strict",
        "-- Gun sound asset ids, written by tools/sounds/upload_sounds.py (gun polish notes 3).",
        "-- An empty string means \"not uploaded\": the client skips that sound.",
        "-- A new upload is silent in game until Roblox moderation approves it.",
        "",
        "return {",
    ]
    for name, key, _ in FILES:
        aid = ids.get(name, {}).get("assetId")
        lines.append(f'\t{key} = "{"rbxassetid://" + aid if aid else ""}",')
    lines.append("}")
    with open(LUAU, "w") as f:
        f.write("\n".join(lines) + "\n")


def main():
    ids = {}
    if os.path.exists(IDS):
        with open(IDS) as f:
            ids = json.load(f)
    only = set(sys.argv[1:])
    failed = []
    for name, _, desc in FILES:
        if only and name not in only:
            continue
        if name in ids:
            print(f"{name}: already uploaded as {ids[name]['assetId']}, skipped")
            continue
        try:
            aid, state = upload(name, desc)
            ids[name] = {"assetId": aid, "moderationState": state}
            print(f"{name}: assetId {aid}, moderation {state}")
        except Exception as e:  # noqa: BLE001
            failed.append(name)
            print(f"{name}: FAILED {e}", file=sys.stderr)
        with open(IDS, "w") as f:
            json.dump(ids, f, indent=2)
    write_luau(ids)
    print("wrote", os.path.normpath(LUAU))
    if failed:
        print("failed (re-run to retry only these):", " ".join(failed), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Uploads tools/sounds/out/*.ogg to Roblox (Open Cloud Assets API) and rewrites
src/shared/SoundIds.luau.

No API key is sent from here: the network proxy adds it. Never put a key in this
file or anywhere in the repo.

Uploads count against a monthly audio quota. Ids already in out/ids.json are kept
and not uploaded again, so a re-run only retries the files that failed. A sound
whose moderation state is Rejected gets an empty id, so the game stays silent for it.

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

# (SoundIds key = file name, comment line before the group or None, description)
GROUPS = [
    ("shots", [
        ("pistol_shot", "Pistol shot"), ("revolver_shot", "Revolver shot"), ("smg_shot", "SMG shot"),
        ("shotgun_shot", "Shotgun shot"), ("ar_shot", "Assault rifle shot"), ("sniper_shot", "Sniper shot"),
        ("plasma_shot", "Plasma gun shot"), ("rocket_launch", "Rocket launch"),
        ("rocket_explode", "Rocket explosion"), ("rocket_loop", "Rocket in flight loop"),
    ]),
    ("reloads (each as long as the gun's reload time)", [
        ("reload_pistol", "Pistol reload"), ("reload_revolver", "Revolver reload"), ("reload_smg", "SMG reload"),
        ("reload_shotgun", "Shotgun reload"), ("reload_ar", "Assault rifle reload"),
        ("reload_sniper", "Sniper reload"), ("reload_plasma", "Plasma gun reload"),
        ("reload_rocket", "Rocket launcher reload"),
    ]),
    ("other", [
        ("empty_click", "Empty magazine click"), ("equip_light", "Equip light gun"),
        ("equip_heavy", "Equip heavy gun"), ("equip_plasma", "Equip plasma gun"),
        ("hit_tick", "Hit marker tick"), ("hit_head", "Headshot hit marker"),
        ("impact_concrete", "Bullet impact on concrete"),
    ]),
]
FILES = [f for _, g in GROUPS for f in g]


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
        "displayName": "Ruins " + name.replace("_", " "),
        "description": "Zombie Ruins: " + desc,
        "creationContext": {"creator": {"userId": CREATOR_USER_ID}},
    }
    code, body = curl([
        "-X", "POST", API + "/assets",
        "--form-string", "request=" + json.dumps(req),
        "-F", "fileContent=@" + path + ";type=audio/ogg",
    ])
    if code in (401, 403):
        print(f"STOP: HTTP {code} from the upload API: {body}", file=sys.stderr)
        sys.exit(2)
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
        "-- Asset ids of the gun sounds, written by tools/sounds/upload_sounds.py (25 files).",
        "-- An empty string means \"no sound\": the client helper (src/client/GunSound.luau)",
        "-- plays nothing for it, with no error. Keys are the file names from the notes, section 4.",
        "-- A new upload stays silent in game until Roblox moderation approves it.",
        "",
        "local SoundIds: { [string]: string } = {",
    ]
    for title, items in GROUPS:
        lines.append("\t-- " + title)
        for key, _ in items:
            e = ids.get(key)
            ok = e and e.get("assetId") and e.get("moderationState") != "Rejected"
            lines.append(f'\t{key} = "{"rbxassetid://" + e["assetId"] if ok else ""}",')
    lines += ["}", "", "return SoundIds"]
    with open(LUAU, "w") as f:
        f.write("\n".join(lines) + "\n")


def main():
    ids = {}
    if os.path.exists(IDS):
        with open(IDS) as f:
            ids = json.load(f)
    only = set(sys.argv[1:])
    failed = []
    for name, desc in FILES:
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

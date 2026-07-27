"""
Sync extracted chapters to the live server.
Reads sync-data.json and POSTs to the sync API endpoint.
"""
import json
import os
import sys
import argparse
from pathlib import Path
import urllib.request
import urllib.error

SYNC_DATA = Path(__file__).resolve().parent.parent / "sync-data.json"

# Default server URL - override with --server
SERVER_URL = os.environ.get("KYUNEN_SERVER", "http://43.131.233.40")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")


def sync(server: str, json_path: str, password: str):
    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    chapters = data.get("chapters", [])
    print(f"Syncing {len(chapters)} chapters to {server}...")

    payload = json.dumps({"chapters": chapters}).encode("utf-8")
    req = urllib.request.Request(
        f"{server}/api/admin/sync",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "x-admin-key": password,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            result = json.loads(resp.read())
            ok = sum(1 for r in result["results"] if r["status"] == "ok")
            err = sum(1 for r in result["results"] if r["status"] != "ok")
            print(f"\nDone: {ok} ok, {err} errors")
            for r in result["results"]:
                if r["status"] != "ok":
                    print(f"  FAIL {r['slug']}: {r.get('error', 'unknown')}")
            return 0 if err == 0 else 1
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"HTTP {e.code}: {body}")
        return 1
    except urllib.error.URLError as e:
        print(f"Connection error: {e.reason}")
        return 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Sync chapters to server")
    ap.add_argument("--server", default=SERVER_URL, help="Server base URL")
    ap.add_argument("--json", default=str(SYNC_DATA), help="Path to sync-data.json")
    ap.add_argument("--password", default=ADMIN_PASSWORD, help="Admin password")
    args = ap.parse_args()

    sys.exit(sync(args.server, args.json, args.password))

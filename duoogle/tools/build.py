#!/usr/bin/env python3
"""Build Duoogle packages.

  duoogle.zip          Chrome / Edge / other Chromium browsers (desktop)
  duoogle-firefox.zip  Firefox desktop and Firefox for Android (phones & tablets)

Chrome for Android and Safari on iPhone don't run extensions, so the Firefox package is the
mobile build. Usage: python3 tools/build.py  (run from anywhere; zips go next to the duoogle folder)
"""
import json, pathlib, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT.parent
SKIP = {"tools", "mascot", "screenshots"}

def files():
    for p in sorted(ROOT.rglob("*")):
        rel = p.relative_to(ROOT)
        if p.is_file() and rel.parts[0] not in SKIP and not p.name.startswith("."):
            yield p, rel

def write(name, manifest):
    with zipfile.ZipFile(OUT / name, "w", zipfile.ZIP_DEFLATED) as z:
        for p, rel in files():
            if rel.as_posix() == "manifest.json":
                z.writestr("duoogle/manifest.json", json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
            else:
                z.write(p, "duoogle/" + rel.as_posix())
    print("wrote", OUT / name)

chrome = json.loads((ROOT / "manifest.json").read_text())
write("duoogle.zip", chrome)

firefox = json.loads(json.dumps(chrome))
# Firefox runs background scripts as an event page instead of a service worker.
firefox["background"] = {"scripts": ["lib/store.js", "lib/sync.js", "background.js"]}
firefox["browser_specific_settings"] = {
    "gecko": {"id": "duoogle@student.project", "strict_min_version": "121.0"},
    "gecko_android": {"strict_min_version": "121.0"},
}
write("duoogle-firefox.zip", firefox)

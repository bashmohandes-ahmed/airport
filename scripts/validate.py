#!/usr/bin/env python3
"""Validate the published airport demo: structure, links, palette, licence.

Stdlib only. Run from the repository root:  python3 scripts/validate.py
Exits non-zero and prints every failure it finds.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
failures = []


def check(condition, message):
    print(("PASS " if condition else "FAIL ") + message)
    if not condition:
        failures.append(message)


def read(name):
    path = ROOT / name
    check(path.is_file(), f"{name} exists")
    return path.read_text(encoding="utf-8") if path.is_file() else ""


html = read("index.html")
readme = read("README.md")
licence = read("LICENSE")

# --- page structure -------------------------------------------------------
check("<title>" in html and "Mansoura" in html, "index.html has a Mansoura title")
check('rel="icon"' in html, "index.html declares a favicon (no missing asset)")
check("Demonstration website with sample" in html,
      "demo/sample-data disclaimer is on the page")
ids = set(re.findall(r'id="([^"]+)"', html))
for needed in ("book", "flights", "parking", "transport", "guide", "help",
               "rows", "q", "actionForm", "msg", "clock", "updated"):
    check(needed in ids, f"index.html contains #{needed}")

# every in-page anchor and every id the script queries must exist
for anchor in sorted(set(re.findall(r'href="#([^"]+)"', html))):
    check(anchor in ids, f"anchor #{anchor} resolves")
for queried in sorted(set(re.findall(r'querySelector\("#([A-Za-z0-9_-]+)"\)', html))):
    check(queried in ids, f"script target #{queried} exists in the page")
check('href="#"' not in html, "no dead '#' links")

# local file references must exist (external URLs and data URIs are skipped)
for ref in sorted(set(re.findall(r'(?:href|src)="([^"]+)"', html))):
    if ref.startswith(("http://", "https://", "data:", "#", "mailto:")):
        continue
    check((ROOT / ref.split("#")[0]).is_file(), f"local reference {ref} exists")

# --- palette: no blue or white backgrounds --------------------------------
banned = re.compile(
    r"background(?:-color)?\s*:\s*(#fff\b|#ffffff\b|white\b|#eef3f6|#e8f0f5|"
    r"#dceeff|#0e7cc4|#19b5d6|#052b45|#073b5e|#032033|#071b29|#0a2a40|"
    r"rgba\(\s*255\s*,\s*255\s*,\s*255)", re.I)
check(not banned.search(html), "no blue or white background declarations")

# --- README links agree with each other -----------------------------------
demo = re.search(r"https://bashmohandes-ahmed\.github\.io/([^/\s]+)/", readme)
repo = re.search(r"https://github\.com/bashmohandes-ahmed/([^\s)]+)", readme)
check(bool(demo), "README links the live demo")
check(bool(repo), "README links the repository")
if demo and repo:
    check(demo.group(1) == repo.group(1),
          f"demo path ({demo.group(1)}) matches repository name ({repo.group(1)})")
check("sample" in readme.lower() and "not an official" in readme.lower(),
      "README labels the data as samples, not an official service")
check("scripts/validate.py" in readme, "README documents this validation script")

# --- licence is the complete MIT text, not a summary ----------------------
for marker in ("MIT License", "Copyright (c) 2026 Ahmed Farag",
               "use, copy, modify, merge, publish, distribute, sublicense",
               "The above copyright notice and this permission notice shall be",
               'THE SOFTWARE IS PROVIDED "AS IS"'):
    check(marker in licence, f"LICENSE contains: {marker[:48]}")

print()
if failures:
    print(f"{len(failures)} check(s) failed")
    sys.exit(1)
print("All checks passed")

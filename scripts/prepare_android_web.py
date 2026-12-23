#!/usr/bin/env python3
"""Prepare the original design artboards as Android WebView pages.

The six *.dc.html files remain untouched. This script only creates build-time
copies, strips the design-preview-only runtime wrapper, and injects the data
bridge used by the Android app.
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "app" / "src" / "main" / "assets" / "www"
OUT.mkdir(parents=True, exist_ok=True)
RUNTIME = ROOT / "mobile" / "runtime" / "app.js"
if not RUNTIME.exists():
    raise SystemExit("Missing mobile/runtime/app.js")
(OUT / "app.js").write_text(RUNTIME.read_text(encoding="utf-8"), encoding="utf-8")
SCREENS = (
    "Main.dc.html",
    "Discover.dc.html",
    "Groups.dc.html",
    "Orders.dc.html",
    "Profile.dc.html",
    "Chat.dc.html",
)

RESPONSIVE = """
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style id="trueapp-responsive">
  html, body { margin:0!important; width:100%; height:100%; min-height:100%; overflow:hidden; }
  body { background:#FAF8F5; -webkit-tap-highlight-color:transparent; }
  body > div:first-of-type {
    width:100%!important; max-width:430px; height:100dvh!important;
    min-height:100dvh; margin:0 auto!important; overflow:hidden;
  }
  button, a, input { -webkit-tap-highlight-color:transparent; }
  input, button { font-family:inherit; }
  .ta-empty { margin:18px 20px; padding:18px; border-radius:18px; background:#FAF8F5;
    color:#6A6258; font-size:14px; line-height:1.5; text-align:center; }
  .ta-action { border:0; border-radius:22px; min-height:42px; padding:0 16px;
    background:#F26B1D; color:#141414; font-weight:700; }
  .ta-card { display:flex; align-items:center; gap:12px; padding:12px 16px;
    margin:8px 16px; background:#FAF8F5; border-radius:18px; color:#141414; text-decoration:none; }
  .ta-muted { color:#777067; font-size:12px; }
</style>
"""

for name in SCREENS:
    source = ROOT / name
    if not source.exists():
        raise SystemExit(f"Missing original screen: {name}")

    html = source.read_text(encoding="utf-8")
    # Move the preview's helmet contents into the actual document head.
    helmet = re.search(r"<helmet>(.*?)</helmet>", html, flags=re.I | re.S)
    if helmet:
        head_additions = helmet.group(1)
        html = html[:helmet.start()] + html[helmet.end():]
    else:
        head_additions = ""

    # The export runtime only boots the canvas editor; the visible inline DOM
    # already contains the screen design, so keep that DOM and its SVG assets.
    html = re.sub(r'<script[^>]+src=["\'][^"\']*_runtime/[^"\']+["\'][^>]*></script>', "", html, flags=re.I)
    html = re.sub(r'<script[^>]*type=["\']text/x-dc["\'][\s\S]*?</script>', "", html, flags=re.I)
    html = re.sub(r"</?x-dc[^>]*>", "", html, flags=re.I)

    html = html.replace("</head>", head_additions + RESPONSIVE + "\n</head>", 1)
    html = html.replace("</body>", '<script defer src="app.js"></script>\n</body>', 1)

    (OUT / name).write_text(html, encoding="utf-8")

index = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#141414">
<title>TrueApp Business</title>
<style>html,body{margin:0;width:100%;height:100%;background:#141414}</style>
</head>
<body><script>location.replace("Main.dc.html");</script></body>
</html>
"""
(OUT / "index.html").write_text(index, encoding="utf-8")

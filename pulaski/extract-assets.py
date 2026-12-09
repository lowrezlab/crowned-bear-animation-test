"""Restore the editable demo's binary assets from the standalone release."""
from pathlib import Path
import base64,re
root=Path(__file__).resolve().parent
html=(root/'Play Pulaski.html').read_text()
for pattern,name in [(r'<script id="station"[^>]*>([^<]+)','station-v4.glb'),(r'<script id="bear"[^>]*>([^<]+)','bear-run.glb')]:
 path=root/'demo'/name
 path.parent.mkdir(exist_ok=True)
 if not path.exists():path.write_bytes(base64.b64decode(re.search(pattern,html)[1],validate=True))

#!/usr/bin/env python3
"""Build a 3D room designer website from site.json.  Usage: python build_site.py site.json OUTPUT_FOLDER"""
import base64, html, json, re, shutil, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
TYPES = r"bed ?room|bed|living|lounge|sofa|dining|kitchen|reading|library|study"
STYLES = [("calm", r"calm|scandi\w*|minimal\w*|nordic|simple|clean|airy|bright|soft|neutral|white"), ("mid", r"mid.?century|retro|vintage|warm|cosy|cozy|autumn|earthy|terracotta|rust"), ("dark", r"dark|moody|dramatic|luxur\w*|hotel|elegant|velvet|deep|emerald"), ("loft", r"industrial|loft|urban|factory|brick|metal|concrete"), ("classic", r"classic\w*|traditional|french|victorian|antique|english|paris\w*"), ("color", r"colou?r\w*|bold|playful|fun|happy|vibrant|boho|bohemian")]
DEFAULT_START = "Warm mid-century living room at sunset"

def fail(msg):
    sys.exit("site.json needs a fix: " + msg)

def text(d, key, limit, need=True, where=""):
    v = d.get(key, "")
    if not isinstance(v, str) or (need and not v.strip()): fail(f'"{where}{key}" must be text.')
    if len(v) > limit: fail(f'"{where}{key}" is {len(v)} letters. Keep it under {limit} so it fits on a phone.')
    return v.strip()

def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]

def main():
    a = sys.argv[1:]
    if len(a) < 2: sys.exit(__doc__)
    try: d = json.loads(Path(a[0]).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e: sys.exit(f"Could not read {a[0]}: {e}")
    v = {k: text(d, k, n) for k, n in (("title", 70), ("description", 170), ("brand", 22), ("headline", 34), ("placeholder", 60))}
    accent = d.get("accent", "#ffc83d")
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", accent): fail('"accent" must be a colour such as #ffc83d.')
    if (lum(accent) + .05) / (lum("#191714") + .05) < 4.5: fail(f'"accent" {accent} is too dark for the dark button text. Use a lighter colour.')
    ch = d.get("chapters")
    if not isinstance(ch, list) or len(ch) != 3: fail('"chapters" needs exactly 3 parts: light, fabric, make it yours.')
    for i, c in enumerate(ch, 1): v[f"c{i}.title"], v[f"c{i}.text"] = text(c, "title", 44, where=f"chapters {i} "), text(c, "text", 170, where=f"chapters {i} ")
    rooms = d.get("rooms") or fail('"rooms" is missing.')
    v["rooms.title"], v["rooms.text"] = text(rooms, "title", 50, where="rooms "), text(rooms, "text", 120, where="rooms ")
    ex, gal, start = d.get("examples", []), rooms.get("gallery", []), text(d, "start", 120)
    if not 1 <= len(ex) <= 4: fail('"examples" needs 1 to 4 sentences.')
    if not 2 <= len(gal) <= 6 or len(gal) % 2: fail('"rooms.gallery" needs 2, 4 or 6 sentences.')
    for s in [start, *ex, *gal]:
        if not isinstance(s, str) or len(s) > 70: fail(f"room sentence too long or not text: {s!r}")
        if not re.search(TYPES, s.lower()): fail(f'say which room it is (living room, bedroom, dining room or reading room): "{s}"')
    out = {k: html.escape(x) for k, x in v.items()}
    parts = re.split(r"(?<=[.!?])\s+", v["headline"])
    out["headline"] = " ".join(f"<span>{html.escape(p)}</span>" for p in parts)
    low = start.lower(); ty = "bedroom" if re.search(r"bed", low) else "dining" if re.search(r"dining|kitchen", low) else "reading" if re.search(r"reading|library|study", low) else "living"
    st = max(STYLES, key=lambda s: len(re.findall(rf"\b(?:{s[1]})\b", low)))[0]
    scene = d.get("scene", "")
    if scene not in ("", "two-bedrooms"): fail('"scene" can only be "two-bedrooms", or leave it out.')
    own = low != DEFAULT_START.lower()
    out["poster"], out["poster_m"] = (f"r_{ty}_{st}",) * 2 if own and not scene else ("poster2", "poster2_m") if scene else ("poster", "poster_m")
    c = d.get("contact"); out["contact"] = ""
    if c:
        link = text(c, "link", 200, where="contact ")
        if not re.match(r"(https://|mailto:|tel:)", link): fail('"contact link" must start with https://, mailto: or tel:')
        out["contact"] = f'<div class="contact"><h2>{html.escape(text(c, "title", 60, where="contact "))}</h2><a class="sun" href="{html.escape(link, quote=True)}">{html.escape(text(c, "button", 30, where="contact "))}</a></div>'
    out["accent"] = accent
    out["json"] = json.dumps({"start": start, "examples": ex, "gallery": gal, "scene": d.get("scene", "")}).replace("<", "\\u003c")
    solo = "--html-only" in a
    page = (Path(a[3]) if solo else HERE / "assets/template.html").read_text(encoding="utf-8")
    page = re.sub(r"@@([\w.]+)@@", lambda m: out[m[1]], page)
    if solo: Path(a[1]).write_text(page, encoding="utf-8", newline="\n"); print("index.html ready"); return
    dest = Path(a[1])
    if dest.exists() and any(dest.iterdir()) and not (dest / "site.js").exists(): sys.exit(f"{dest} already has other files in it. Choose a new folder name.")
    shutil.copytree(HERE / "assets/site", dest, dirs_exist_ok=True); (dest / "photos").mkdir(exist_ok=True)
    for name, data in json.loads((HERE / "assets/photos.json").read_text(encoding="utf-8")).items(): (dest / "photos" / name).write_bytes(base64.b64decode(data))
    (dest / "index.html").write_text(page, encoding="utf-8", newline="\n")
    z = dest.parent / (dest.name + ".zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
        n = [p for p in sorted(dest.rglob("*")) if p.is_file()]
        for p in n: f.write(p, p.relative_to(dest))
    print(f"{dest}/ is ready: open index.html. {len(n)} files. {z.name} ({z.stat().st_size / 1e6:.1f} MB) is the one to put online.")

main()

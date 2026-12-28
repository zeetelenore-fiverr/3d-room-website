---
name: 3d-room-website
description: Builds a finished, realistic 3D website where visitors type a sentence, see a furnished room in real 3D, and drag the furniture around. Use when someone asks for a 3D website, an interior design or furniture website, a room designer, or a 3D showroom page. Makes a ready-to-host folder and zip from one small site.json file.
---

# 3D room website

You write one small file, `site.json`. The script turns it into a complete website: real 3D room, scroll story, room designer, phone layout. Do not write HTML, CSS or 3D code yourself.

## Steps

1. Read the request. If the business name is missing, ask for it in one short question. Decide the rest yourself.
2. Copy `assets/example.json` to `site.json` and rewrite every text for this person. Keep the same keys.
3. Run `python scripts/build_site.py site.json my-site` from this skill's folder, or give the full paths. If it prints "site.json needs a fix", fix exactly that and run it again.
4. Give the person the zip that the script made. Tell them: unzip it and open `index.html` to look, and put the zip online as it is.

## site.json

| Key | What to write | Limit |
|---|---|---|
| `title`, `description` | For Google and the browser tab | 70, 170 letters |
| `brand` | The business name | 22 |
| `headline` | One or two very short sentences | 34 |
| `placeholder` | Example text inside the box | 60 |
| `accent` | One light colour for buttons, like `#ffc83d`. It has dark text on it | |
| `start` | The room that opens first | 70 |
| `scene` | Optional. `"two-bedrooms"` opens the big ready-made room first: a grey bed and a teal bed side by side, with a shelf, hanging plants and a woven lamp. It replaces the room in `start`, so use it only when they ask for that room. Leave it out for every other request | |
| `examples` | 1 to 4 room sentences people can click | 70 each |
| `chapters` | Exactly 3, in this order: moving daylight, close-up fabric, moving furniture. The 3D camera always shows these three things, so the words must match. With `scene`, the close-up shows the blankets on the teal bed | 44 title, 170 text |
| `rooms` | `title`, `text`, and `gallery` with 2, 4 or 6 room sentences | |
| `contact` | Optional: `title`, `button`, `link` (`mailto:`, `tel:` or `https://`) | |

Every room sentence needs a room: living room, bedroom, dining room or reading room. Add one style word: calm, mid-century, moody, loft, classic or colourful. Optional: a time (morning, sunset, night), a colour and a piece ("green velvet sofa"), "no plants", "with a chandelier".

## Rules

- Never invent prices, reviews, awards, addresses or contact details. Use `hello@example.com` if none was given, and say so.
- Say truthfully what the page does: the sentence box works by matching words, unless the owner connects an AI model (see below). Do not call it AI in the text of the site before that.
- Keep the credits at the bottom of the page. The velvet sofa needs it.
- Write short, plain sentences. No "elevate", "unleash" or "seamless".

## If they ask

- **Change the furniture:** open `index.html`, press "Open the designer". "Copy link" saves a room as a link.
- **A smarter design for one room:** in the designer, type a wish and press "Ask Claude". It copies a prompt. Paste it into Claude, then paste the answer back into the box.
- **Real AI inside the page:** the project on GitHub has `functions/api/design.js` for Cloudflare Pages with Workers AI. That is a developer step.
- **Put it online:** make a free Cloudflare account, open Workers & Pages, choose "Drag and drop your files" and give it the zip. Do not send people to Cloudflare Drop: this site is too big for it.

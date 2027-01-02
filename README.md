# 3D room website

A Claude skill that builds a realistic 3D website. Visitors type a sentence, see a furnished room, and drag the furniture around.

![Two bedrooms side by side in real 3D, made with this project](cover.webp)

It is real 3D in the browser, with photographed fabric and wood. No video, no paid 3D tools, no server.

## Make your own

1. Download **3d-room-website.zip** from this page. Do not unzip it.
2. In Claude, open **Plugins**, click **Add**, then **Upload plugin**, and choose the zip. (If you see **Customize** instead, open **Customize > Skills** and upload it there.) **Create and edit files** must be on in **Settings > Capabilities**.
3. Start a new chat and type something like:

   > Use the 3d-room-website skill. Make a 3D website for my furniture shop, Oak & Linen. Start with a calm white bedroom in the morning. Use a soft green for the buttons. The contact button emails hello@example.com. Do not invent prices or reviews.

4. Claude gives you a zip. Unzip it and open `index.html`.

Want the room from the picture above? Add this line: "Start with the two-bedroom room."

Using Claude Code? Copy the `3d-room-website` folder into `~/.claude/skills/`.
No Claude? Edit `site.json` yourself and run `python scripts/build_site.py site.json my-site` inside the skill folder. You only need Python.

## Put it online

- **Cloudflare Pages:** make a free Cloudflare account, open Workers & Pages, choose **Drag and drop your files**, and give it the zip. [Cloudflare's guide](https://developers.cloudflare.com/pages/get-started/direct-upload/) shows the buttons. The site has 244 files, all under 1 MB, so it fits the limits there. Cloudflare Drop (the page without an account) did not work in our test on 28 December: the site is too big for it.
- **AWS:** the AWS Free plan lasts up to 6 months or until your credits run out. After that the site goes offline unless you upgrade.

## Is there AI inside the page?

The box on the page reads your words with simple rules, so it is instant, free and private. For smarter designs, press **Ask Claude** in the designer: it copies a prompt for Claude, and you paste the answer back. Developers can connect Cloudflare Workers AI with `functions/api/design.js`. That part has not been tested on a live Cloudflare account yet.

## Speed

On a 2018 laptop with basic Intel graphics normal rooms run at about 46 frames a second and the big two-bedroom room at about 34. The picture gets sharper when you stop moving.

## Licence

The code is MIT. Use it for your own sites and for client work. Models, photos, paintings and the font have their own licences in `THIRD-PARTY.md`. Keep the credit line at the bottom of the page.

# My site

A small website you edit in one file. No build step, no dependencies.

## Customising

| I want to change…                      | Edit                                  |
| -------------------------------------- | ------------------------------------- |
| Name, text, services, links, footer    | `site.json`                           |
| Colours and font                       | `"theme"` section of `site.json`      |
| Spacing, sizes, layout                 | `public/style.css`                    |
| Favicon or add images                  | `public/` (use as `/your-image.jpg`)  |

Font: use any name from fonts.google.com, e.g. `"Fraunces"` or `"DM Sans"`.
To remove a section (About, items, contact), delete its block from `site.json`.

## Preview on your computer

Needs Node 18+.

    node server.js

Then open http://localhost:3000. Refresh the page after each edit.

## Deploy to Railway

1. Put this folder in a GitHub repository.
2. On railway.com: **New Project → Deploy from GitHub repo**, pick the repo.
   Railway detects Node and runs `npm start` automatically.
3. Open the service → **Settings → Networking → Generate Domain** to check it works.

## Use your own domain

1. In the service, go to **Settings → Networking → Custom Domain** and enter your domain (e.g. `www.yourdomain.com`).
2. Railway shows the DNS record(s) to add. At your domain registrar, add them exactly as shown (usually a CNAME, sometimes a TXT record as well).
3. Wait for DNS to update (minutes to a few hours). Railway issues the HTTPS certificate automatically.

If you want the bare domain (`yourdomain.com` with no `www`): your DNS provider needs to support CNAME flattening or ALIAS records (Cloudflare does). If it doesn't, use `www` and set up a redirect from the bare domain at your registrar.

## Updating the live site

Edit `site.json`, commit and push to GitHub. Railway redeploys in about a minute.

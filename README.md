# Iron Heart Studios website

A small Node site with no dependencies. Content lives in `site.json`, styling in `public/style.css`.

## Editing content (no code)

Go to `/admin`, log in, and edit Games, Updates, Sneak peeks, Socials, Team and About. Click **Save changes**.
On the live site, saving commits to GitHub and Railway redeploys in about a minute.

Set these variables in Railway (service → Variables):

| Variable | Value |
| --- | --- |
| `ADMIN_PASSWORD` | A long, unique password |
| `GITHUB_TOKEN` | Fine-grained token for this repo only, with **Contents: Read and write** |
| `GITHUB_REPO` | `OllieOatMeal/ironheartstudioswebsite` |
| `GITHUB_BRANCH` | `website-redesign` |

Without `GITHUB_TOKEN` the editor writes files on the machine it runs on (handy for `node server.js` locally).

## Run locally

    ADMIN_PASSWORD=test node server.js

Then open http://localhost:3000 (editor at /admin). Needs Node 18+.

# Shaahid Zumri

"Launching soon" page for [shaahidzumri.com](https://shaahidzumri.com): a rugby move that plays on a loop, with a day match and a night match.

It is plain HTML, CSS and JavaScript with no build step.

| File | What it does |
| --- | --- |
| `public/index.html` | Copy and page structure |
| `public/style.css` | Layout, colours, type |
| `public/match.js` | The match: timings, players, stadium |
| `public/main.js` | Runs the match and the day/night switch |

## Run it

```bash
python -m http.server 8000 --directory public
```

## Deploy

```bash
npx wrangler deploy
```

It runs on Cloudflare as the `shaahid-zumri` Worker.

## Font

Barlow Condensed, under the SIL Open Font License (`public/fonts/OFL.txt`).

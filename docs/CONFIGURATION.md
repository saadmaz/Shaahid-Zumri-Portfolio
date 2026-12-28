# Configuration

There are no environment variables and no secrets.

| Setting | Where |
| --- | --- |
| Domains and Worker name | `wrangler.jsonc` |
| Page colours, one set per theme | Top of `public/style.css` |
| Stadium colours, one set per theme | `THEMES` in `public/match.js` |
| Loop length and the moment of the try | `LOOP`, `WIPE`, `DIVE` and `TRY` in `public/match.js` |
| Frame shown for reduced motion | `STILL` in `public/match.js` |
| Node.js version for the checks | `.nvmrc` |
| Lint and format rules | `biome.json` |

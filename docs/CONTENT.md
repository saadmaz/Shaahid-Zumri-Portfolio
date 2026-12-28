# Content

| What | Where |
| --- | --- |
| Headline, subtitle, page title and link preview text | `public/index.html` |
| Words on the pitch-side boards | `words` in `public/match.js` |
| Name on Shaahid's tag | `SHAAHID` in `paintPlayer` in `public/match.js` |
| Kits for both teams and the referee | `KITS` in `public/match.js` |
| Skin, hair and headgear of the players | `LOOKS` in `public/match.js`; Shaahid uses the fifth one |
| Timings of the passes | `PASSES` in `public/match.js` |

The kits and the players' looks are invented. Replace them with Shaahid's real team colours and look when they are known.

After changing the timings, run `npm test`. It fails if a pass goes forward, if two players hold the ball, or if the try falls short of the line.

<div align="center">

# Shaahid Zumri

The home of rugby player Shaahid Zumri on the web. For now: a launching page where the match never stops.

[![Site](https://img.shields.io/badge/site-shaahidzumri.com-ff5b1f?labelColor=17263a)](https://shaahidzumri.com)
[![CI](https://github.com/saadmaz/Shaahid-Zumri-Portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/saadmaz/Shaahid-Zumri-Portfolio/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-0.1.0-17263a)
[![License](https://img.shields.io/badge/license-all_rights_reserved-17263a)](LICENSE)

<img src="docs/assets/night-match.webp" alt="The launching page: a rugby team attacking under floodlights, with Shaahid marked by a yellow ring" width="820">

</div>

## About

| | |
| --- | --- |
| **Owner** | Shaahid Zumri |
| **Status** | Launching page is live. The full site comes next. |
| **Site** | [shaahidzumri.com](https://shaahidzumri.com) |
| **Contact** | [Open an issue](https://github.com/saadmaz/Shaahid-Zumri-Portfolio/issues/new/choose) |
| **Maintainer** | [@saadmaz](https://github.com/saadmaz) |

## Features

- **A full rugby move on a loop:** four passes, tackles, a fend, a sidestep, a diving try and the celebration
- **Follows the laws:** passes never go forward, and a test makes sure of it
- **Day match and night match**, following the system theme until the visitor chooses
- **Broadcast touches:** a player marker, a name tag, pitch-side boards and a wipe between replays
- **Responsive**, with the camera on the ball carrier at every size
- **Reduced motion** shows a still of Shaahid running clear
- **No framework, no build step and nothing to install** for visitors or for hosting

## Architecture

`public/match.js` turns a time in the loop into a finished frame, with no stored state in between. That makes any moment of the match easy to test and to look at. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

| Area | Tools |
| --- | --- |
| Page | HTML, CSS, JavaScript modules |
| Animation | Canvas 2D |
| Type | Barlow Condensed, served from the site |
| Quality | Biome, Node.js test runner, GitHub Actions |
| Hosting | Cloudflare Workers (static assets) |

## Getting started

You need Node.js 24 or newer.

```bash
git clone https://github.com/saadmaz/Shaahid-Zumri-Portfolio.git
cd Shaahid-Zumri-Portfolio
npm install        # tools for the checks; the site itself has no dependencies
npm run dev        # http://localhost:8787
```

Any static file server pointed at `public/` works too.

## Configuration

There are no environment variables and no secrets. Hosting is set up in `wrangler.jsonc`; the rest is in [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

## Project structure

```text
public/
  index.html   Text and page structure
  style.css    Layout, colours, type
  match.js     The match: timings, players, stadium
  main.js      Runs the match and the day/night switch
  fonts/       Barlow Condensed and its licence
tests/         Checks on the match
docs/          Documentation
wrangler.jsonc Hosting
```

## Quality checks

| Command | What it does |
| --- | --- |
| `npm run lint` | Finds likely mistakes |
| `npm run format:check` | Checks formatting (`npm run format` fixes it) |
| `npm test` | Plays the whole match and checks the passes, the ball and the try |

CI runs all of them on every pull request and on `main`.

## Deployment

```bash
npm run deploy
```

This publishes `public/` to Cloudflare. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Documentation

Start at [docs/README.md](docs/README.md). To change the text, kits or timings, go straight to [docs/CONTENT.md](docs/CONTENT.md).

## Releases and versioning

Versions follow [Semantic Versioning](https://semver.org). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).

## Security

Report problems privately, as described in [SECURITY.md](SECURITY.md).

## License

All rights reserved; see [LICENSE](LICENSE). The font keeps its own open licence, listed there.

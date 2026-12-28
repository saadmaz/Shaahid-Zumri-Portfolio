# Contributing

1. Create a branch from `main`: `feat/...`, `fix/...`, `docs/...` or `chore/...`.
2. Make small commits with [conventional messages](https://www.conventionalcommits.org), such as `feat: add a conversion kick after the try`.
3. Run the checks:

   ```bash
   npm run lint && npm run format:check && npm test
   ```

4. Open a pull request into `main`. CI has to pass. Pull requests are merged with a merge commit.

## House rules

- Keep `match.js` a pure function of time: no state between frames, no `Math.random()` while drawing.
- Rugby first. If the move changes, it still has to be a legal one, and the tests should say so.
- No runtime dependencies and no build step; see [ADR 0001](docs/adr/0001-no-framework-no-build-step.md).
- Check the day match, the night match and a phone width before asking for a review.
- Do not add facts about Shaahid, such as teams, caps or results, unless he has confirmed them.

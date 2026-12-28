# Release

1. Make sure `main` is green in CI and the release content is merged.
2. In a branch, set the new version in `package.json` (`npm version <version> --no-git-tag-version`) and move the "Unreleased" notes in `CHANGELOG.md` under it. Merge it.
3. Deploy, following [DEPLOYMENT.md](../DEPLOYMENT.md).
4. Open [shaahidzumri.com](https://shaahidzumri.com) on desktop and on a phone, in both themes.
5. Publish the release: `gh release create v<version> --title v<version> --notes "<the changelog entry>"`.

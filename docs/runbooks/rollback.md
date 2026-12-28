# Rollback

Go back to the version that was live before:

```bash
npx wrangler deployments list --name shaahid-zumri
npx wrangler rollback <version-id> --name shaahid-zumri
```

Then open [shaahidzumri.com](https://shaahidzumri.com) to confirm, and revert the change on `main` through a pull request, so that the next deploy does not bring the problem back.

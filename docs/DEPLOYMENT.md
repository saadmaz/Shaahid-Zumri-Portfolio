# Deployment

The site runs on Cloudflare as static files, in the Worker `shaahid-zumri`, on `shaahidzumri.com` and `www.shaahidzumri.com`. You need access to the Cloudflare account that holds the domain.

```bash
npx wrangler login   # once
npm run deploy
```

There is nothing to build: `public/` is published as it is. A first deploy to a new domain can take a few minutes to reach everyone.

If something goes wrong, follow the [rollback runbook](runbooks/rollback.md).

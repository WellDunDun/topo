# Publish Topo

Publish `WellDunDun/fine-tune-along` as a standalone public repository. Push the release branch with its Git history so Kit's original commits and authorship stay visible. The credits and full license notices are in the [README](../README.md#credits-and-licenses) and [public/licenses](../public/licenses/).

1. Push the intended release commit to `main` in the new repository. Enable GitHub Issues and wait for CI to pass.
2. In GitHub's `production` environment, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as secrets. Use the Cloudflare account that owns the `danielpetro.dev` zone.
3. Run the Deploy workflow manually on `main`. The production Worker serves `topo.danielpetro.dev` and redirects page requests from `fine-tune-along.danielpetro.dev` to the matching URL. Existing tabs can still load their course assets from the former host. Keep the custom domains in [wrangler.jsonc](../wrangler.jsonc) and [site-domain.ts](../src/lib/site-domain.ts) in sync.
4. On the public URL, verify that the welcome lesson plays, the transcript follows it, and the first Python example appears beside the text. Follow the links to the tested recipes from the SFT, DPO, and vision exercises. In Evaluation Lab, score all 24 tickets and download the raw outputs. In Tool Calling Lab, run both proposals, inspect a held-out result, and download the run details. Check the Player code, Course source, and Course Discord links.
5. Check that the homepage exposes an absolute `og:image` URL and that `/og/home.png` loads publicly. Share the public player URL and the repository in the announcement. Credit Hugging Face for the course and Kit Langton for the player.

To deploy locally with Wrangler authenticated to the Cloudflare account that owns the domain, run the same guarded command from the release commit. If your login has access to multiple accounts, set `CLOUDFLARE_ACCOUNT_ID` to the account that owns the zone first.

```sh
CONFIRM_PRODUCTION_DEPLOY=fine-tune-along bun run cf:deploy
```

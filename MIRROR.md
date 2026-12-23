# Portfolio article mirror
The existing GitHub Pages blog remains unchanged until the portfolio upgrade is deployed and the mirror is activated.

## Activation
1. Verify the production portfolio's public `/api/blog` returns published articles, including DataClinic.
2. Merge this mirror branch.
3. In this repository's Settings > Pages, select **GitHub Actions** as the deployment source.
4. Run **Sync portfolio articles to GitHub Pages** manually once. It then runs every six hours.

The workflow uses the public portfolio feed only, no tokens for the database or admin. It validates the response, excludes private/future articles, safely renders Markdown, and adds canonical article URLs referencing the portfolio. If the feed is inaccessible or malformed, the workflow fails before deployment, leaving the previous website online. Article path IDs stay stable. The first DataClinic article retains its previous GitHub Pages path.
 
The original Jekyll files are retained as a fallback. To return to branch-based publishing, select Deploy from a branch and main/root. In that mode, GitHub Pages shows the original version rather than the CMS mirror.

`node --test scripts/mirror.test.mjs` verifies the feed contract, visibility and rendering.

Build output is written to a new `mirror-dist` directory. Existing output is not overwritten; CI starts from a clean checkout.

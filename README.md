# gh-pages: stable demo link

This branch only serves https://montesgp.github.io/receipt-risk-detector/, the link published on
social media. It redirects to wherever the live demo runs (see `docs/adr/0004-single-public-demo-environment.md`
on `main`), so the published link never has to change.

The demo sleeps when idle (`docs/adr/0005-serverless-sleep-for-the-public-demo.md` on `main`).
`index.html` therefore wakes both services, explains the first-visit wait (Spanish or English,
from the browser language) and opens the demo as soon as it answers; a warm demo opens at once.

To move the demo, replace the URLs in `index.html` (the `noscript` refresh, `DEMO_URL`,
`API_HEALTH_URL` and the two fallback links) and push. `og.png` is the 1200x630 link-preview image.

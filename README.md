# gh-pages: stable demo link

This branch only serves https://montesgp.github.io/receipt-risk-detector/, the link published on
social media. It redirects to wherever the live demo runs (see `docs/adr/0004-single-public-demo-environment.md`
on `main`), so the published link never has to change.

To move the demo, replace the demo URL in `index.html` (meta refresh, `DEMO_URL` and the fallback
link) and push. `og.png` is the 1200x630 link-preview image.

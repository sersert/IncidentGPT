# IncidentGPT documentation site

The site builds with Vite, React and TypeScript. GitHub Pages serves the production bundle from [sersert.github.io/IncidentGPT](https://sersert.github.io/IncidentGPT/). The separate [operator UI](../ui/README.md) connects to the incident API. The example on this site runs entirely in the browser.

## Edit a guide

1. Edit the matching Markdown files in [docs/en](docs/en/) and [docs/ru](docs/ru/). Keep the title and introductory paragraph in plain text.
2. Give each second-level heading a stable ID in an HTML comment. Use the same IDs and order in both languages.

```markdown
# Install with Helm

Use an isolated Kubernetes cluster.

## Build the images <!-- images -->
```

The section URL is `#/en/installation?s=images`. Links to sibling guides such as `[Test alerts](examples.md)` stay in the selected language. Reference files under the repository’s `docs/` directory with `../../../docs/`. Use `../../public/images/` for screenshots. The site and GitHub render the same sources.

Navigation is in `src/data/navigation.ts`. The interactive architecture and configuration pages use `src/i18n/`, `src/data/` and `src/lib/generator.ts`. Update `referenceSections` in `src/data/guides.ts` when you change their headings.

## Preview locally

From `website/`, run the following commands with Node.js 22.

```bash
npm ci
npm run dev
```

To show the sign-in link, set `VITE_PRODUCT_URL` to an HTTP or HTTPS instance URL without credentials. The Pages workflow reads the repository variable `INCIDENTGPT_PRODUCT_URL`. Only the upstream repository has a fallback address. Theme and language preferences stay in the browser.

## Verify the Pages build

```bash
npm run lint
npm run typecheck
npm test
VITE_BASE_PATH=/IncidentGPT/ npm run build
npx playwright install chromium
npm run test:browser
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium browser. Playwright starts a local preview under the production path and checks both languages on desktop and mobile.

The [CI workflow](../.github/workflows/ci.yml) saves the candidate commit, checksums, screenshots and bundle as `github-pages-candidate` for seven days. The [Pages workflow](../.github/workflows/pages.yml) publishes `website/dist` on changes to the site on `main`.

# IncidentGPT documentation site

The site builds with Vite, React and TypeScript. GitHub Pages serves the production bundle from [sersert.github.io/IncidentGPT](https://sersert.github.io/IncidentGPT/). The separate [operator UI](../ui/README.md) connects to the incident API. The example on this site runs entirely in the browser.

The home page opens in Russian if the browser’s preferred language is Russian (`ru` or a regional variant such as `ru-KZ`). Otherwise it opens in English. Choose **RU** or **EN** to save your preference for future visits. A link with `#/ru` or `#/en` opens that translation without changing your preference.

## Edit a guide

1. Edit the matching Markdown files in [docs/en](docs/en/) and [docs/ru](docs/ru/). Keep the title and introductory paragraph in plain text.
2. Give each second-level heading a stable ID in an HTML comment. Use the same IDs and order in both languages.

```markdown
# Install with Helm

Use an isolated Kubernetes cluster.

## Build the images <!-- images -->
```

The section URL is `#/en/installation?s=images`. Links to sibling guides such as `[Test alerts](examples.md)` stay in the selected language. Reference files under the repository’s `docs/` directory with `../../../docs/`. Use `../../public/images/` for screenshots. The site and GitHub render the same sources.

For a runbook, use the exact alert name as the heading. Put the lowercase ID comment on the next line so GitHub generates an anchor without a trailing hyphen. The enricher builds URLs such as `#/en/runbooks/kubepodcrashlooping`. Keep the short versions in [the English ConfigMap](../docs/examples/runbooks.en.yaml) and [the Russian ConfigMap](../docs/examples/runbooks.ru.yaml) in sync.

Navigation is in `src/data/navigation.ts`. The interactive architecture and configuration pages use `src/i18n/`, `src/data/` and `src/lib/generator.ts`. Update `referenceSections` in `src/data/guides.ts` when you change their headings.

## Preview locally

Use Node.js 22 and a POSIX shell. For Go, install the toolchain pinned in [preview/go.mod](preview/go.mod). Both CI and Pages read this file. The preview module requires Go 1.25 or later because it imports the AI worker. The [standalone sanitizer](../sanitizer/go.mod) has a lower minimum.

Run these commands from `website/`.

```bash
npm ci
npm run dev
```

To show the sign-in link, set `VITE_PRODUCT_URL` to an HTTP or HTTPS instance URL without credentials. The Pages workflow reads the repository variable `INCIDENTGPT_PRODUCT_URL`. Only the upstream repository has a fallback address. Theme and language preferences stay in the browser.

The README screenshots in `docs/images/` at the repository root show `#/en` in light mode and `#/ru` in dark mode. Capture the Pages build at 1360 × 876 with reduced motion enabled and save as lossless WebP.

GitHub and the site share [grouping.svg](public/images/grouping.svg), [log-excerpt.svg](public/images/log-excerpt.svg) and [sanitizer.svg](public/images/sanitizer.svg). In a guide, use a Markdown image with localized alt text and a relative path such as `../../public/images/sanitizer.svg`. The site adds playback controls and stacks the diagram on narrow screens. Keep the result readable with reduced motion enabled.

## Test the sanitizer in the browser

Open `#/en/sanitizer?s=playground` or `#/ru/sanitizer?s=playground`. The first section runs the [Go masking engine](../sanitizer/internal/masking/masking.go) in a dedicated Web Worker. A single alert uses the [worker’s formatters](../ai-worker/alertfmt/alert.go). Arrays, unknown fields and other JSON use the two destination policies directly. The separate `sanitizer-example` table still compares the fixed sample across six destinations and three IP modes.

The `predev` and `prebuild` scripts compile [the preview](preview/) to WebAssembly and copy the matching Go runtime into `public/sanitizer/`. These generated files stay out of Git. Restart the dev server after changing Go code. Only the sanitizer guide loads these assets.

Keep the input in memory. The editor sends up to 64 KiB to the worker with `postMessage`. It needs no server endpoint or signing key. To check this, let the example load, take the browser offline and edit `recent_logs`. Only the model prompt should change. Reload online to reset the sample.

## Preview a branch on a fork

In the fork’s Pages settings, select **GitHub Actions**. Allow the feature branch in the `github-pages` environment, then run **Deploy GitHub Pages** from that branch. This publishes to the fork’s Pages URL. Run the workflow again to refresh it after a push.

For branches other than `main`, the workflow sets `VITE_DOCS_SOURCE` so **View source** and sample files open at the deployed commit. The project link still points to the upstream repository.

## Verify the Pages build

```bash
npm run lint
npm run typecheck
(cd preview && go test ./...)
npm test
VITE_BASE_PATH=/IncidentGPT/ npm run build
npx playwright install chromium
npm run test:browser
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium browser. Playwright starts a local preview under the production path and checks both languages on desktop and mobile.

The [CI workflow](../.github/workflows/ci.yml) saves the candidate commit, checksums, screenshots and bundle as `github-pages-candidate` for seven days. The [Pages workflow](../.github/workflows/pages.yml) publishes `website/dist` on changes to the site on `main`.

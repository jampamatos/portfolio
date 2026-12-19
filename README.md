# Jampindows

Jampa Matos' personal portfolio with a Windows 98-inspired desktop. About Me, Career, Projects and Contact run in a static HTML, CSS and TypeScript application. The site supports English, Brazilian Portuguese and Spanish.

## Run locally

Use Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://127.0.0.1:3000/). The dev command compiles TypeScript and starts the static server. Run `npm run build` again after changing TypeScript. Use `npm start` to serve the current generated files directly.

For the optional Docker setup, run `docker compose -f docker/docker-compose.yaml up --build` and open the same address.

## Share a window

Open the window or project and copy the URL from your browser. The portfolio supports `#about`, `#career`, `#projects`, `#contact` and `#projects/<id>`. An unknown link lands on the desktop.

## Validate changes

```sh
npm run typecheck
npm test
npm run check:generated
npx playwright install chromium
npm run test:e2e
```

The unit suite uses Node's built-in test runner. The browser suite starts its own loopback server and simulates EmailJS, external navigation and the embedded Wikipedia article. It saves screenshots in `test-results/`. To use an already installed Chrome, set the `JAMPINDOWS_TEST_CHANNEL` environment variable to `chrome` before running `npm run test:e2e`.

## Edit content

- Add a project image in `src/assets/projects/` and register its stable `id`, `order`, image path, dimensions and available links in `src/data/projects.json`. Each project uses the same detail view. Add `category`, `technologies` and a verified `status` when available. Localize category and status names under `projectWindow`.
- Add the matching `projects.<id>.title`, `summary` and `details` entries in `src/locales/en.json`, `pt.json` and `es.json`. Keep the existing project IDs and relative order.
- Edit the career timeline, language levels, and skill evidence in `src/data/career.json` and their copy under `careerWindow` in each locale. Keep the timeline in reverse chronological order and use existing project or milestone IDs for evidence. Certificate documents appear when the timeline has a certificate with a document link.
- Edit UI copy in the same locale files. Update the English fallback text in the HTML alongside the English locale. The tab title uses `site.title`. Search metadata, the canonical URL and the sharing preview live in `index.html`.
- Prepare future Knowledge Base articles with a title, slug, language, type and sources. For real cases, include the context, diagnosis, supporting evidence and confirmed outcome. Review drafts before adding them to the planned Knowledge Base.
- Keep `src/js/` in sync through `npm run build`. GitHub Pages serves the generated JavaScript from the repository with the current custom domain.

[Architecture and verification](docs/architecture.md)

## Publish and roll back

GitHub Pages serves the repository root from `main` at the domain in `CNAME`. Build and verify the generated JavaScript, then open a pull request with the browser test results and the changes that affect the public site. After approval, merge into `main` and follow the Pages deployment for that commit in GitHub Actions. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

After deployment, check HTTPS on the custom domain, the favicon and sharing image, and the résumé. Open and reload the shared Career and project URLs, switch languages and check the project images. Verify the form with the mocked browser tests before release.

If a release fails, record the failing URL and deployed commit. With approval, revert the release through a pull request, wait for the rollback deployment and repeat the production checks. Keep the existing DNS configuration while diagnosing a code release. [Reverting a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/reverting-a-pull-request)

Icons are inspired by classic Windows 98 resources. The contact form loads EmailJS when someone submits a valid form. Its browser key is a public identifier. Store private credentials in the provider dashboard or server-side settings. [EmailJS public key guidance](https://www.emailjs.com/docs/faq/is-it-okay-to-expose-my-public-key/)

[MIT License](LICENSE)

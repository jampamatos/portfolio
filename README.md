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

The unit suite uses Node's built-in test runner. The browser suite starts its own loopback server and simulates EmailJS, badges and exit navigation. It saves screenshots in `test-results/`. To use an already installed Chrome, set the `JAMPINDOWS_TEST_CHANNEL` environment variable to `chrome` before running `npm run test:e2e`.

## Edit content

- Add a project image in `src/assets/projects/` and register its stable `id`, `order`, image path and available links in `src/data/projects.json`. Each project uses the same detail view. Add `category`, `technologies` and a verified `status` when available. Localize category and status names under `projectWindow`.
- Add the matching `projects.<id>.title`, `summary` and `details` entries in `src/locales/en.json`, `pt.json` and `es.json`. Keep the existing project IDs and relative order.
- Edit the career timeline, language levels, and skill evidence in `src/data/career.json` and their copy under `careerWindow` in each locale. Keep the timeline in reverse chronological order and use existing project or milestone IDs for evidence. Certificate documents appear when the timeline has a certificate with a document link.
- Edit UI copy in the same locale files. Where the HTML contains English fallback copy, update it alongside the English locale. The About template supports emphasis and the existing résumé link.
- Keep `src/js/` in sync through `npm run build`. GitHub Pages serves the generated JavaScript from the repository with the current custom domain.

[Architecture and verification](docs/architecture.md)

Icons are inspired by classic Windows 98 resources. Social badges use Shields.io, and the contact form uses EmailJS.

[MIT License](LICENSE)

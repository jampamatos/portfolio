# Jampindows architecture

## Application and publishing

GitHub Pages serves the static application from the repository root. Keep the current `CNAME`, relative asset URLs and generated ES modules in `src/js/`. The local and Docker server uses sirv and serves only the portfolio's public paths. The validation workflow has read-only repository permissions and runs independently of Pages publishing.

`src/ts/main.ts` wires the shell, localization, window manager, app actions and static content. Splash, translations and catalog loading have independent lifecycles. The HTML keeps the window templates inline with the shell so features can open without fetching markup.

- `app/splash.ts` plays the introduction on entry from the desktop. The desktop becomes interactive when the introduction finishes. Shared links and reduced-motion settings skip the introduction and its image request.
- `app/windows.ts` owns the registry, lifecycle, focus and stacking. Window regions are named by their title bars. `app/window-manager/` holds geometry, window states and pointer interactions. The compact layout starts at 1024 px in both CSS and TypeScript. When the viewport crosses into that layout, the most recent managed window is retained.
- `app/menus.ts` defines stable app IDs, titles and templates. Icons and generated menus dispatch through the same actions. Each feature supplies its own content.
- The hash router opens shared app and project links and preserves the deployment path and query. Opening from the desktop, menus or project cards adds a history entry. Closing the linked window updates that entry to the remaining active app or desktop. In the compact layout, closing a project detail returns to the project grid.
- `app/project-catalog.ts` validates data and builds localized projects. `app/project-view.ts` renders cards and details, and `app/projects.ts` coordinates the windows. A project can be added through its catalog and locale entries.
- `app/career.ts` loads the Career catalog and `app/career-view.ts` renders the professional profile, timeline, evidence and documents. Dates use year or month precision according to their source. The timeline uses the [Customer Umbrella site mark](https://customerumbrella.com/wp-content/themes/customerumbrella/assets/logo-mark.png) and the [Stats Perform site icon](https://icons.duckduckgo.com/ip3/statsperform.com.ico). Evidence points to timeline entries or to the existing project routes. Planned studies are displayed as such until there are published references.
- `app/localization.ts` validates local JSON, resolves the requested locale and uses English fallback for missing strings. Standard copy renders as text. Rich About copy is limited to emphasis and the existing résumé link.
- `app/contact.ts` owns the form state. `app/email.ts` loads the browser SDK on the first valid submission and allows a retry after a loading failure. The form disables repeated sends, keeps the input on failure and provides a direct email link. Contact links render from the local HTML.
- `src/css/styles.css` imports CSS in explicit order. Shell, window chrome, dialogs, features and breakpoints have separate stylesheets.

## Compatibility and checks

Preserve the desktop apps, ten projects and their order, PT-BR/EN/ES, shared routes and the exit confirmation. The browser checks the window title bars, keyboard focus, narrow layouts, external navigation and offline form states. Test the desktop drag, resize, focus and restore flows and the single-secondary-window mobile flow. Keep tests for missing resources, invalid data, keyboard navigation, safe contact submission and the confirmation URL intercepted in the browser.

`npm ci` is the lockfile-based installation path. The old pnpm declaration did not have a matching lockfile. Node's test runner covers calculations and data without another library. Playwright provides browser automation and screenshots. sirv replaces the prior local-only HTTP server and its flagged dependency tree. Those packages are development dependencies. The public site still uses plain HTML, CSS and built TypeScript modules.

Ignore local cache and test outputs. Build before reviewing the generated output with `npm run check:generated`. Keep the browser screenshots as evidence of layout and behavior when changing CSS or window code.

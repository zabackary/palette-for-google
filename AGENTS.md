# Notes for agents

The README covers what the extension does and where code lives. This is what isn't obvious from either.

## Commands

- Before committing: `pnpm typecheck && pnpm test && pnpm build`.
- Run Vitest with `pnpm test` or `pnpm exec vitest`. `pnpx vitest` downloads its own copy, which can't find `jsdom`.
- Unless explicitly permitted, leave checks in a real browser to the user, and tell them what is worth looking at.
- Work on a branch and commit in small steps, with messages like `refactor: …`, `build: …` or `docs: …`.

## Trying changes in Chrome

When you may use the user's browser, the `dev-helper` extension lets you load a build without them clicking reload:

- `pnpm dev` rebuilds on every save, reloads the extension and refreshes open tabs of the themed apps, the user's included. `curl -X POST localhost:8790/reload` does the same by hand, and `curl localhost:8790/status` shows the last result and whether the helper is connected.
- One may be running already, so check the status first. If it was started before `scripts/dev.ts` or `rolldown.config.ts` last changed, it still builds the old way. Ask before stopping one you didn't start.
- To load what is in `dist` without a rebuild or a refresh of the user's tabs, open any `http://localhost` page and run `dispatchEvent(new CustomEvent("reload-extension", { detail: { name: "Palette for Google", tabs: [] } }))`. The answer is the `detail` of a `reload-extension-result` event. Then reload your own tab.
- The helper doesn't pick up a new manifest or version. For that, ask the user to click reload on `chrome://extensions`.
- To see what a site's variables reach, override them on the page with a color far from the palette and look for what stays. Reload the tab afterwards.

## Build

- Each script is a build of its own in `rolldown.config.ts`, because content scripts can't load shared chunks. The order matters: the first build empties `dist`, and the last adds everything else and makes `dist-firefox`.
- `@rollup/plugin-typescript` doesn't work here: TypeScript 7 no longer has the compiler API it needs.
- The version is only in `package.json`. `options.html` is generated from `popup.html`.

## Code

- `src/contracts.ts` must not import anything, as it is bundled into a script that runs inside the Sheets page.
- Create style elements for themed pages with `ownStyle()`, or `Themer` will recolor them. Copies of fetched stylesheets are the exception, as they are meant to be recolored.
- `Themer` edits the page's own rules, so it has to keep each original for as long as its sheet can come back.
- A site with variables of its own can say in `names` what each one means, as Gemini does. That beats listing colors, because one blue can be both a role and part of a logo's gradient.
- A page's site can differ from its app. `appForUrl` says whose settings apply and `siteForUrl` whose styles, which for the editors' homepages is `editorHome`, a site that is no app.
- Dark detection exists because many apps have a dark theme of their own and nothing says when it is on. Frames also need it to match the page around them.
- A render that fails is deliberately not retried.
- `chrome.storage.local` has a quota that settings and cached stylesheets share, so anything cached needs a limit.
- Variables take their colors from the library's roles, and plain colors keep the tone Google gave them, as nothing says which role they play. In light theme the library's surfaces are up to two tones darker, so a plain white next to one can show. `googleTones` gives a site's variables Google's tones instead.
- Search leaves `variables` on because a few of its newer components use them, though most don't. That is why it has `googleTones`.

## Tests

- Tests run in Node. Files that need a DOM start with `// @vitest-environment jsdom`, which lacks `adoptedStyleSheets`, `OffscreenCanvas` and the loading of linked stylesheets, so stub those.
- Before changing the color code, compare old and new output on random CSS. That caught a change in how `black` is read that the tests had missed.

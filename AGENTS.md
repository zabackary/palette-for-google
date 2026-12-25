# Notes for agents

The README covers what the extension does and where code lives. This is what isn't obvious from either.

## Commands

- Before committing: `pnpm typecheck && pnpm test && pnpm build`.
- Run Vitest with `pnpm test` or `pnpm exec vitest`. `pnpx vitest` downloads its own copy, which can't find `jsdom`.
- Unless explicitly permitted, leave checks in a real browser to the user, and tell them what is worth looking at.
- Work on a branch and commit in small steps, with messages like `refactor: …`, `build: …` or `docs: …`.

## Build

- Each script is a build of its own in `rolldown.config.ts`, because content scripts can't load shared chunks. The order matters: the first build empties `dist`, and the last adds everything else and makes `dist-firefox`.
- `@rollup/plugin-typescript` doesn't work here: TypeScript 7 no longer has the compiler API it needs.
- The version is only in `package.json`. `options.html` is generated from `popup.html`.

## Code

- `src/contracts.ts` must not import anything, as it is bundled into a script that runs inside the Sheets page.
- Create style elements for themed pages with `ownStyle()`, or `Themer` will recolor them. Copies of fetched stylesheets are the exception, as they are meant to be recolored.
- `Themer` edits the page's own rules, so it has to keep each original for as long as its sheet can come back.
- Dark detection exists because many apps have a dark theme of their own and nothing says when it is on. Frames also need it to match the page around them.
- A render that fails is deliberately not retried.
- `chrome.storage.local` has a quota that settings and cached stylesheets share, so anything cached needs a limit.
- Variables take their colors from the library's roles, and plain colors keep the tone Google gave them, as nothing says which role they play. In light theme the library's surfaces are up to two tones darker, so a plain white next to one can show. `googleTones` gives a site's variables Google's tones instead.
- Search leaves `variables` on because a few of its newer components use them, though most don't. That is why it has `googleTones`.

## Tests

- Tests run in Node. Files that need a DOM start with `// @vitest-environment jsdom`, which lacks `adoptedStyleSheets`, `OffscreenCanvas` and the loading of linked stylesheets, so stub those.
- Before changing the color code, compare old and new output on random CSS. That caught a change in how `black` is read that the tests had missed.

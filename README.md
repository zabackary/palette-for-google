![Calendar in light theme next to Docs in dark theme, both in the same pink palette, with the extension's popup open](docs/screenshots/overview.png)

<div align="center">
  <img src="public/icons/128.png" alt="" width="64" height="64" />

  <h1>Palette for Google</h1>
</div>

Palette for Google is a browser extension that recolors Google's web apps from a color of your choice. Apps will use that color's Material 3 palette in place of Google's default blue and gray, with optional support for dark mode.

[Install](#install) / [Screenshots](#screenshots) / [Development](#development)

_This is an unofficial project and isn't made or endorsed by Google. The majority of the code was written by Claude Opus 5.6._

## Install

You'll need Chrome 111 or later, or Firefox 153 or later. Other Chromium browsers are likely supported, but I haven't tested them.

Once I have the time (and money, apparently), you'll be able to download it from the Chrome Web Store. For now, spring over [GitHub Releases](https://github.com/zabackary/palette-for-google/releases), download and unpack the zip, and load it as a development extension in your browser (see step 3). You won't automatically receive updates. I consider the project mostly finished, but to make sure you receive any bug fixes, make sure to either [subscribe to the releases feed, if you use a feed reader](https://github.com/zabackary/palette-for-google/releases.atom) or star the project so releases surface in your GitHub feed.

If you like building from source, use Node.js 24 or later to build it:

1. Clone this repo: `git clone https://github.com/zabackary/palette-for-google.git`.
2. In its folder, run:

   ```sh
   pnpm install
   pnpm run build
   ```

3. Load it in your browser:
   - In Chrome, open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and choose the `dist` folder.
   - In Firefox, open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on" and choose `manifest.json` in the `dist-firefox` folder. Firefox removes temporary add-ons when it closes, so you have to load it again each time. If you use Firefox and want me to consider packaging, please open a GH discussion.

A setup page will open after the first install to help you get set up.

## Settings

Click the extension's toolbar button while you're in one of the apps to change its settings.

- Color and style: choose a preset or any custom color, then one of four palette styles (Tonal, Vibrant, Expressive or Neutral). The generated theme applies to every app. In Firefox, you can also sync your color to your Firefox theme. Unfortunately, Chrome does not offer a way to programmatically watch the browser theme.
- App enable/disable switch: turn the theme off for any app you'd rather leave alone.
- Force dark theme: attempts to provide dark styles for Docs, Sheets, Slides, Drawings, Vids, Classroom and Contacts, which don't have a dark theme of their own. These apps are modern enough that theme coverage is decent, but there might be some issues. I've tried to fix most of the ones I've found -- for the rest, report them on GitHub issues, please! For other apps, use the built-in appearance setting.
- Match content to theme: blends the canvas to your background for Docs and Sheets using fancy SVG filters. It blends white pages and cells into the background. In dark theme, images may look inverted. Your files don't change, only how they look on your screen.
- Add animations for legacy applications: adds ripples and menu animations that older apps like Docs are missing. This is something that has always bothered me.

## Screenshots

<table>
  <tr>
    <td>Docs<br /><a href="docs/screenshots/docs.jpg"><img src="docs/screenshots/docs.jpg" alt="Docs in dark theme" /></a></td>
    <td>Drive<br /><a href="docs/screenshots/drive.jpg"><img src="docs/screenshots/drive.jpg" alt="Drive in light theme" /></a></td>
    <td>Sheets<br /><a href="docs/screenshots/sheets.jpg"><img src="docs/screenshots/sheets.jpg" alt="Sheets in dark theme" /></a></td>
  </tr>
  <tr>
    <td>Calendar<br /><a href="docs/screenshots/calendar.jpg"><img src="docs/screenshots/calendar.jpg" alt="Calendar in light theme" /></a></td>
    <td>Slides<br /><a href="docs/screenshots/slides.jpg"><img src="docs/screenshots/slides.jpg" alt="Slides in dark theme" /></a></td>
    <td>Chat<br /><a href="docs/screenshots/chat.jpg"><img src="docs/screenshots/chat.jpg" alt="Chat in light theme" /></a></td>
  </tr>
  <tr>
    <td>Vids<br /><a href="docs/screenshots/vids.jpg"><img src="docs/screenshots/vids.jpg" alt="Vids in dark theme" /></a></td>
    <td>Gemini<br /><a href="docs/screenshots/gemini.jpg"><img src="docs/screenshots/gemini.jpg" alt="Gemini in light theme" /></a></td>
    <td>Classroom<br /><a href="docs/screenshots/classroom.jpg"><img src="docs/screenshots/classroom.jpg" alt="Classroom in dark theme" /></a></td>
  </tr>
  <tr>
    <td>Keep<br /><a href="docs/screenshots/keep.jpg"><img src="docs/screenshots/keep.jpg" alt="Keep in light theme" /></a></td>
    <td>Tasks<br /><a href="docs/screenshots/tasks.jpg"><img src="docs/screenshots/tasks.jpg" alt="Tasks in dark theme" /></a></td>
    <td>Meet<br /><a href="docs/screenshots/meet.jpg"><img src="docs/screenshots/meet.jpg" alt="Meet in light theme" /></a></td>
  </tr>
  <tr>
    <td>Contacts<br /><a href="docs/screenshots/contacts.jpg"><img src="docs/screenshots/contacts.jpg" alt="Contacts in dark theme" /></a></td>
    <td>Translate<br /><a href="docs/screenshots/translate.jpg"><img src="docs/screenshots/translate.jpg" alt="Translate in light theme" /></a></td>
    <td>Google Account<br /><a href="docs/screenshots/google-account.jpg"><img src="docs/screenshots/google-account.jpg" alt="Google Account in dark theme" /></a></td>
  </tr>
  <tr>
    <td>Search<br /><a href="docs/screenshots/search.jpg"><img src="docs/screenshots/search.jpg" alt="Search in light theme" /></a></td>
  </tr>
</table>

## Permissions and privacy

The extension will need to read and change your data on `google.com` sites to theme the pages. It also reads stylesheets from `www.gstatic.com`, where Google hosts some of them.

There are no analytics or central server, so please leave a star on GitHub if you use it! We use your browser's built-in sync to sync the colors.

## How?

Google is slowly migrating their web apps to allow dynamic theming -- they just hardcode the dynamic theme tokens. This extension redefines those CSS variables, named `--gm3-sys-color-*` or `--dt-*`, to the user's palette, using the roles that Material Color Utilities generates. To prevent patches of unthemed content, colors written directly into the stylesheets are looked up in a table of Google's standard colors and swapped for the same tone in the color palette. For this fallback approach, it is possible for the lookup to target incorrect colors. Keep relies on the second method alone. Some apps also have variables of their own, which are themed by their names: Chat, Tasks and Translate have a few for parts that don't use the tokens yet, and Gemini has whole sets (`--gem-sys-color--*`, `--lumi-sys-color--*` and `--bard-color-*`), so the colors of its brand stay. Search mostly relies on the lookup, but a few of its newer components use the variables. Those keep the tones of Google's own colors, so they match the rest of the page. In Docs, Slides, Vids, Drive, Calendar and Tasks, the variables cover enough that the fallback is off by default. The same goes for the homepages of Docs, Sheets, Slides and Vids, which list your files, but not for the apps launcher and account menu. To turn it on or off for the app in the open tab, right-click the logo in the popup and use "Use CSS variables only". "Use CSS variables only for pseudo-sites" in the same menu does this for those homepages and menus, which aren't apps. The menu can also reset everything to the defaults, for one app, for the pseudo-sites or for all sites.

The Google Docs, Slides, Sheets, and Vids editors are slowly being migrated by Google to Wiz, Google's internal framework that implements Material Design properly. Most dialogs and sidebars are currently reimplemented this way, and those new ones use theme tokens. Because of this, Google Docs' token coverage is almost 100%. I'm a big, big fan of this migration and hope to see it complete soon! (p.s. if you know someone that works at Google, I would love to see a blog post about this.)

Forcing a dark theme asks the palette generator to use dark tones. The pages in Docs and cells in Sheets are drawn on a canvas, which CSS colors can't reach, so if "Match content to theme" is enabled, SVG filter tricks are used to theme those. We ask the browser to use grayscale rendering for text in that case, because subpixel rendering will not look great.

Google changes its apps often. Especially for legacy apps without token support, it's possible a change might break theming. If you see that, please open an issue with the app's name and a screenshot (check it for private information first).

## Development

```sh
pnpm run build       # build into dist/ and dist-firefox/
pnpm run typecheck   # check types
pnpm run test        # run the tests in test/ with Vitest
pnpm run dev         # rebuild on save and reload the extension
```

For `pnpm run dev` to reload Chrome, also load the `dev-helper` folder as an unpacked extension. It's a separate management extension that turns Palette off and on again after each build, then refreshes open tabs of the themed apps (except Sheets, Slides and Vids, which you have to refresh yourself). After changing `src/manifest.json`, click reload on `chrome://extensions`. `dev-helper` was made mostly so Claude could iterate by itself without me having to constantly reload the extention.

`pnpm run dev` only reloads Chrome. In Firefox, reload the extension from `about:debugging` after a build.

Each app has its own file in `src/sites`, with its addresses (`at`), any extra colors, its CSS fixes and any frames to leave alone (`skipsFrame`). To add one, write a file that exports a `Site` (see `src/sites/site.ts`) and list it in `src/sites/index.ts`. Pages that only embed themed apps, like Gmail, are an `Embedder` instead. The apps launcher and account menu have a `Site` too, in `src/sites/bar.ts`, but as they aren't an app, it isn't in the list. The same goes for the homepages of the editors, in `src/sites/editor-home.ts`, which follow the settings of the editor they belong to. The color math is in `src/color`, and the code that applies it to pages is in `src/content`. The version number comes from `package.json`. Because this is vibe coded, I'm pretty sure the app is not very well refactored, so I would recommend just asking an AI agent to implement it for you instead of touching it by hand.

## Credits

Written by Claude Opus 5.6. We use Google's [Material Color Utilities](https://github.com/material-foundation/material-color-utilities) to generate palettes.

## License

[MIT](LICENSE)

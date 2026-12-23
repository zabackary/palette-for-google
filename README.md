<img src="public/icons/128.png" alt="" width="64" />

# Palette for Google

Palette for Google is a browser extension that recolors Google's web apps. You pick a color, it builds a Material 3 palette from it, and the apps use that palette in place of Google's default blue and gray.

![Calendar in light theme next to Docs in dark theme, both in the same pink palette, with the extension's popup open](docs/screenshots/overview.png)

It works with Drive, Calendar, Classroom, Docs, Sheets, Slides, Vids, Tasks, Chat, Meet, Contacts, Google Account, Translate, Gemini, Keep and Google Search. Tasks and Chat are also themed inside Gmail, but Gmail itself isn't.

This is an unofficial project and isn't made or endorsed by Google.

## Install

You need Chrome 111 or later, or Firefox 153 or later, and Node.js 20 or later to build it. Other Chromium browsers may work, but they haven't been tested.

1. Clone or download this repository.
2. In its folder, run:

   ```sh
   npm install
   npm run build
   ```

3. Load it in your browser:
   - In Chrome, open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and choose the `dist` folder.
   - In Firefox, open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on" and choose `manifest.json` in the `dist-firefox` folder. Firefox removes temporary add-ons when it closes, so you have to load it again each time.

A setup page opens after the first install. Reload any Google tabs you already had open, or let the last step of the setup do it.

## Settings

Click the extension's toolbar button while you're in one of the apps to change its settings. "Show all apps" opens a page with every app on it.

- Color and style: choose a preset or any custom color, then one of four palette styles (Tonal, Vibrant, Expressive or Neutral). These apply to every app. In Firefox, you can also have the color follow your Firefox theme.
- App switches: turn the theme off for any app you'd rather leave alone.
- Force dark theme: for Docs, Sheets, Slides, Vids, Classroom and Contacts, which don't have a dark theme of their own. Expect some styling issues, though Docs holds up well. For the other apps, use the app's own appearance setting.
- Match content to theme: for Docs and Sheets. It blends white pages and cells into the background. In dark theme, images may look inverted. Your files don't change, only how they look on your screen.
- Add animations for legacy applications: adds ripples and menu animations that older apps like Docs are missing. It's off by default.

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

Your browser will say the extension can read and change your data on `google.com` sites. It needs that to edit the pages' styles. It also reads stylesheets from `www.gstatic.com`, where Google hosts some of them.

There are no analytics, and the extension has no server. Your settings are kept in the browser's sync storage, so they follow you to other computers if you have sync turned on. Copies of some Google stylesheets are cached on your computer so that pages can be themed sooner.

## How it works

Most of these apps get their colors from CSS variables named `--gm3-sys-color-*`, so the extension redefines those. Colors written directly into the stylesheets are looked up in a table of Google's standard colors and swapped for the same tone in your palette. Keep, Gemini, Translate and Search rely on the second method alone.

Forcing a dark theme moves each color to the tone that plays the same role in a dark Material 3 scheme. The pages in Docs and cells in Sheets are drawn on a canvas, which CSS colors can't reach, so "Match content to theme" uses an SVG filter.

Google changes its apps often, and a change on their side can leave something the wrong color. If you see that, please open an issue with the app's name and a screenshot (check it for private information first).

## Development

```sh
npm run build       # build into dist/ and dist-firefox/
npm run typecheck   # check types
npm run dev         # rebuild on save and reload the extension
```

For `npm run dev` to reload Chrome, also load the `dev-helper` folder as an unpacked extension. It's a separate extension that turns Palette off and on again after each build, then refreshes open tabs of the themed apps (except Sheets, Slides and Vids, which you have to refresh yourself). After changing `manifest.json`, click reload on `chrome://extensions`.

`npm run dev` only reloads Chrome. In Firefox, reload the extension from `about:debugging` after a build.

Each app has its own file in `src/sites`, with its address, any extra colors and its CSS fixes. To add one, write a file that exports a `Site` (see `src/sites/site.ts`) and list it in `src/sites/index.ts`. The code that does the recoloring is in `src/content`.

## Credits

Written by Claude Opus 5.6 for [zabackary](https://github.com/zabackary). The palettes come from Google's [Material Color Utilities](https://github.com/material-foundation/material-color-utilities).

## License

[MIT](LICENSE)

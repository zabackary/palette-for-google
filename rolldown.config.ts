import { cp, readFile, rm, writeFile } from "node:fs/promises";
import { type Plugin, type RolldownOptions, defineConfig } from "rolldown";

const root = import.meta.dirname;

const readJson = async (path: string) => JSON.parse(await readFile(`${root}/${path}`, "utf8"));
const writeJson = (path: string, value: unknown) =>
  writeFile(`${root}/${path}`, JSON.stringify(value, null, 2) + "\n");

/** Firefox runs background scripts in a page instead, and wants to know more about an extension. */
function firefoxManifest({ minimum_chrome_version, background, ...manifest }: Record<string, any>) {
  return {
    ...manifest,
    background: { scripts: [background.service_worker] },
    browser_specific_settings: {
      gecko: {
        // Identifies the extension for good, so it must never change once published.
        id: "palette-for-google@zabackary",
        // The first to let content scripts read adoptedStyleSheets.
        strict_min_version: "153.0",
        data_collection_permissions: { required: ["none"] },
      },
    },
  };
}

/** The options page is the popup with room to spread out. */
async function writeOptionsPage() {
  const popup = await readFile(`${root}/public/popup.html`, "utf8");
  const body = '<body class="';
  if (!popup.includes(body)) throw new Error(`popup.html has no ${body}…"> to make the options page from`);
  await writeFile(`${root}/dist/options.html`, popup.replace(body, `${body}page `));
}

/** Adds everything but the scripts, which all have to be there already, and copies the result for Firefox. */
const extension: Plugin = {
  name: "extension",
  async writeBundle() {
    await cp(`${root}/public`, `${root}/dist`, { recursive: true });
    await writeOptionsPage();
    // Firefox refuses Chrome's manifest, so that must not be there even for a moment.
    await rm(`${root}/dist-firefox`, { recursive: true, force: true });
    await cp(`${root}/dist`, `${root}/dist-firefox`, { recursive: true });
    const { manifest_version, name, ...rest } = await readJson("src/manifest.json");
    const { version } = await readJson("package.json");
    const manifest = { manifest_version, name, version, ...rest };
    await writeJson("dist/manifest.json", manifest);
    await writeJson("dist-firefox/manifest.json", firefoxManifest(manifest));
  },
};

const SCRIPTS = {
  background: "src/background.ts",
  content: "src/content/index.ts",
  popup: "src/popup/popup.ts",
  onboarding: "src/onboarding/onboarding.ts",
  "sheets-page": "src/page/sheets.ts",
};

// One build each, in this order, as content scripts can't load shared chunks.
const builds = Object.entries(SCRIPTS).map(
  ([name, input], i, all): RolldownOptions => ({
    cwd: root,
    input: { [name]: input },
    platform: "browser",
    transform: { target: "chrome111" },
    plugins: i === all.length - 1 ? [extension] : [],
    output: { dir: "dist", format: "iife", entryFileNames: "[name].js", cleanDir: i === 0 },
  }),
);

export default defineConfig(builds);
export { builds };

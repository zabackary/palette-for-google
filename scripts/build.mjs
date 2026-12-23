import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Firefox runs background scripts in a page instead, and wants to know more about an extension. */
function firefoxManifest({ minimum_chrome_version, background, ...manifest }) {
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

export async function build() {
  await mkdir(`${root}/dist`, { recursive: true });
  await esbuild.build({
    absWorkingDir: root,
    entryPoints: {
      background: "src/background.ts",
      content: "src/content/index.ts",
      popup: "src/popup/popup.ts",
      onboarding: "src/onboarding/onboarding.ts",
      "sheets-page": "src/page/sheets.ts",
    },
    outdir: "dist",
    bundle: true,
    format: "iife",
    target: "chrome111",
    logLevel: "warning",
  });
  await cp(`${root}/public`, `${root}/dist`, { recursive: true });
  // The options page is the popup with room to spread out.
  const popup = await readFile(`${root}/public/popup.html`, "utf8");
  await writeFile(`${root}/dist/options.html`, popup.replace('<body class="', '<body class="page '));
  // Firefox gets the same files with a manifest of its own.
  await cp(`${root}/dist`, `${root}/dist-firefox`, {
    recursive: true,
    // Firefox refuses Chrome's, so it must not be there even for a moment.
    filter: (source) => !source.endsWith("manifest.json"),
  });
  const manifest = JSON.parse(await readFile(`${root}/public/manifest.json`, "utf8"));
  await writeFile(`${root}/dist-firefox/manifest.json`, JSON.stringify(firefoxManifest(manifest), null, 2) + "\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build();
  console.log("Built dist/ and dist-firefox/");
}

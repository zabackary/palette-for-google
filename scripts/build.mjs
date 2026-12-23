import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));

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
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build();
  console.log("Built dist/");
}

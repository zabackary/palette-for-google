import { cp, mkdir } from "node:fs/promises";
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
      "sheets-page": "src/page/sheets.ts",
    },
    outdir: "dist",
    bundle: true,
    format: "iife",
    target: "chrome111",
    logLevel: "warning",
  });
  await cp(`${root}/public`, `${root}/dist`, { recursive: true });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build();
  console.log("Built dist/");
}

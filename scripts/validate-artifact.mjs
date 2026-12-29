import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--offline") {
  const artifact = await readFile(resolve(projectRoot, "dist/index.html"));
  const html = artifact.toString("utf8");
  assert.match(html, /^<!doctype html>/i, "Missing built HTML document");
  assert.match(html, /<title>CrisisRoute[^<]*<\/title>/, "Missing CrisisRoute title");
  assert.match(html, /<script type="module"[^>]*>[\s\S]+?<\/script>/, "Missing inline app module");
  assert.match(html, /<style[^>]*>[\s\S]+?<\/style>/, "Missing inline stylesheet");
  assert.match(html, /<div id="root"><\/div>/, "Missing app root");
  assert.match(html, /<\/html>\s*$/, "Incomplete HTML document");
  // Data credits are included in the offline file by Vite, even for a docs-only update.
  const notices = html.match(/<template id="license-notices">([\s\S]*?)<\/template>/)?.[1];
  assert.ok(notices, "Missing license notices");
  const creditFiles = [
    "data/FLOOD-MAP-LICENSE.txt",
    "data/SOURCES.md",
    "data/south/SOURCES.md",
    "data/south/POPULATION.md",
    "data/flow/SOURCES.md",
  ];
  for (const file of creditFiles) {
    const raw = await readFile(resolve(projectRoot, file), "utf8");
    const escaped = raw.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
    assert.ok(raw.trim() && notices.includes(escaped), `Missing or stale offline credits for ${file}`);
  }
  console.log(JSON.stringify({
    creditFiles: creditFiles.length,
    format: "offline-html",
    bytes: artifact.byteLength,
    sha256: createHash("sha256").update(artifact).digest("hex"),
    note: "Artifact structure and identity only; use browser workflows to verify behavior."
  }));
} else {
  assert.equal(args.length, 0, "Usage: node scripts/validate-artifact.mjs [--offline]");
  const workerPath = resolve(projectRoot, "dist/server/index.js");
  const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

  const [source, manifest] = await Promise.all([
    readFile(workerPath, "utf8"),
    readFile(manifestPath, "utf8"),
  ]);
  JSON.parse(manifest);

  // A data URL forces ESM parsing even though the generated output has no package.json.
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
  const workerModule = await import(moduleUrl);
  assert.equal(
    typeof workerModule.default?.fetch,
    "function",
    `${pathToFileURL(workerPath)} must export default.fetch`,
  );

  console.log("Artifact is valid ESM and exports default.fetch");
}

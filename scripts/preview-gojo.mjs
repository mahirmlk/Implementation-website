import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const args = process.argv.slice(2);
if (!args[0]) {
  console.error("Usage: npm run model:preview -- /path/to/gojo-cinematic.glb");
  process.exit(1);
}
const script = fileURLToPath(new URL("./import-gojo.mjs", import.meta.url));
const result = spawnSync(process.execPath, [script, ...args, "--local-preview"], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

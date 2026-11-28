import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const args = process.argv.slice(2);
const archive = args.shift();
if (!archive || !args.includes("--rights-confirmed")) {
  console.error("Usage: npm run model:prepare -- path/to/satoru-gojo.zip --credit 'Actual artist / license' --source https://... --rights-confirmed [--enable]");
  process.exit(1);
}
const option = key => { const i = args.indexOf(key); return i >= 0 ? args[i + 1] : ""; };
if (!option("--credit") || !option("--source")) {
  console.error("Provide the original artist attribution and verified source URL.");
  process.exit(1);
}
const root = fileURLToPath(new URL("../", import.meta.url));
const temp = mkdtempSync(resolve(tmpdir(), "gojo-"));
const glb = resolve(temp, "gojo-cinematic.glb");
const run = (program, params) => {
  const result = spawnSync(program, params, { cwd: root, stdio: "inherit", shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(program + " failed with exit code " + result.status);
};
try {
  run(process.env.BLENDER_BIN || "blender", ["--background", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1", "--python", resolve(root, "scripts/prepare-gojo.py"), "--", resolve(archive), glb]);
  run(process.execPath, [resolve(root, "scripts/import-gojo.mjs"), glb, ...args]);
} catch (error) {
  console.error(error.message);
  console.error("Install Blender 4.2+ and put blender on PATH, or set BLENDER_BIN to its executable. No model will be imported if export or validation fails.");
  process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true });
}

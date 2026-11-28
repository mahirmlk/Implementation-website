import { readFile, writeFile, mkdir } from "node:fs/promises";
import ts from "typescript";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";

// Three's exporter only needs the binary subset of FileReader in Node.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then(result => {
      this.result = `data:${blob.type};base64,${Buffer.from(result).toString("base64")}`;
      this.onloadend?.();
    });
  }
};
const source = await readFile(new URL("../src/lib/gojo-model.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
// Resolve Three from this repository when importing a data-URL module.
const code = outputText.replace('from "three"', `from "${import.meta.resolve("three")}"`);
const { createGojoModel } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const model = createGojoModel();
const glb = await new GLTFExporter().parseAsync(model, { binary: true });
await mkdir(new URL("../public/models/", import.meta.url), { recursive: true });
await writeFile(new URL("../public/models/gojo.glb", import.meta.url), Buffer.from(glb));
console.log(`Exported public/models/gojo.glb (${(glb.byteLength / 1024).toFixed(0)} KB)`);

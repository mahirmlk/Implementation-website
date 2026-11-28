import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import ts from "typescript";
const source = await readFile(new URL("../src/components/intro/timeline.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { stageAt, characterPose, smooth } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
assert.equal(stageAt(0).number, "01");
assert.equal(stageAt(.15).number, "02");
assert.equal(stageAt(.35).number, "03");
assert.equal(stageAt(.55).number, "04");
assert.equal(stageAt(.80).number, "05");
assert.equal(stageAt(1).number, "05");
assert.equal(characterPose(0).rise, 0);
assert.equal(characterPose(.37).rise, 1);
assert.equal(characterPose(.50).gesture, 0);
assert.equal(characterPose(.75).gesture, 1);
assert.equal(characterPose(.99).exit, 1);
for (let i = 0; i <= 100; i++) {
  const p = i / 100;
  for (const value of Object.values(characterPose(p))) assert.ok(value >= 0 && value <= 1);
  assert.ok(smooth(p, .1, .9) <= smooth(Math.min(1, p + .01), .1, .9));
}
const earlier = characterPose(.6);
characterPose(.95);
assert.deepEqual(characterPose(.6), earlier);
console.log("Cinematic timeline assertions passed.");

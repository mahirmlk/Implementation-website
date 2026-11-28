import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const modelPath = args[0];
const option = name => { const index = args.indexOf(name); return index < 0 ? "" : args[index + 1] || ""; };
let credit = option("--credit");
let source = option("--source");
const localPreview = args.includes("--local-preview");
const posterPath = option("--poster");
const eyeMaterials = option("--eyes").split(",").map(s => s.trim()).filter(Boolean);
const enable = localPreview || args.includes("--enable");
if (!modelPath || (!localPreview && (!credit || !source || !args.includes("--rights-confirmed")))) {
  console.error("Usage: npm run model:import -- model.glb --credit 'Artist / license' --source https://... --rights-confirmed [--poster poster.webp] [--eyes Iris_L,Iris_R] [--enable]");
  process.exit(1);
}
const input = await readFile(resolve(modelPath));
if (input.length > 10 * 1024 * 1024) throw Error("GLB exceeds 10 MiB hard limit. Optimize it first.");
if (input.length < 20 || input.toString("ascii",0,4) !== "glTF" || input.readUInt32LE(4) !== 2 || input.readUInt32LE(8) !== input.length) throw Error("Expected a complete glTF 2.0 binary.");
let json = null, bin = null;
for (let offset = 12; offset < input.length;) {
  if (offset + 8 > input.length) throw Error("Truncated GLB chunk.");
  const length = input.readUInt32LE(offset), type = input.readUInt32LE(offset+4);
  const start = offset + 8, end = start + length;
  if (end > input.length || length % 4) throw Error("Invalid GLB chunk.");
  if (type === 0x4e4f534a && !json) json = JSON.parse(input.toString("utf8", start, end).trim());
  if (type === 0x004e4942 && !bin) bin = input.subarray(start,end);
  offset = end;
}
if (!json || !bin || json.asset?.version !== "2.0") throw Error("Missing glTF JSON or binary chunk.");
if (localPreview) {
  const metadata = json.asset?.extras || {};
  credit ||= [metadata.author, metadata.license].filter(Boolean).join(" / ");
  source ||= metadata.source || "";
  if (!credit || !source) throw Error("Asset attribution missing; pass --credit and --source.");
  console.warn("Local preview only. Do not commit or publish the model until distribution rights have been checked.");
}
if (new URL(source).protocol !== "https:") throw Error("Use a valid HTTPS source / attribution URL.");
if (json.buffers?.length !== 1 || json.buffers[0].uri || json.buffers[0].byteLength > bin.length) throw Error("Require one embedded binary buffer.");
if ((json.images || []).some(image => image.uri || !Number.isInteger(image.bufferView))) throw Error("All image textures must be embedded as buffer views.");
const unsupported = ["KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_texture_basisu"];
if ((json.extensionsUsed || []).some(extension => unsupported.includes(extension))) throw Error("Export ordinary glTF; compressed decoders are not configured.");
const joints = new Set();
let skinned = false;
for (const node of json.nodes || []) {
  if (!Number.isInteger(node.skin) || !Number.isInteger(node.mesh)) continue;
  const skin = json.skins?.[node.skin], mesh = json.meshes?.[node.mesh];
  if (!skin?.joints?.length || !mesh?.primitives?.length) continue;
  if (!mesh.primitives.every(primitive => Number.isInteger(primitive.attributes?.JOINTS_0) && Number.isInteger(primitive.attributes?.WEIGHTS_0))) continue;
  skinned = true;
  for (const index of skin.joints) joints.add(index);
}
if (!skinned || joints.size < 15) throw Error("Expected a real skinned humanoid with at least 15 joints.");
const clip = json.animations?.find(animation => animation.name === "DomainExpansion");
if (!clip?.channels?.length || !clip.samplers?.length) throw Error("Missing baked DomainExpansion animation.");
const animatedJoints = new Set(clip.channels.filter(channel => joints.has(channel.target?.node) && channel.target?.path === "rotation").map(channel => channel.target.node));
if (animatedJoints.size < 3) throw Error("DomainExpansion must animate multiple actual skeletal joints.");
const durations = clip.samplers.map(sampler => json.accessors?.[sampler.input]?.max?.[0] ?? 0);
if (!durations.some(value => Number.isFinite(value) && value > 0)) throw Error("Animation has no positive duration.");
const available = new Set((json.materials || []).map(material => material.name));
for (const name of eyeMaterials) if (!available.has(name)) throw Error("Unknown eye material: " + name);
let poster = "", posterBuffer;
if (posterPath) {
  const extension = extname(posterPath).toLowerCase();
  if (![".png",".webp"].includes(extension)) throw Error("Poster must be PNG or WebP.");
  if ((await stat(posterPath)).size > 1024 * 1024) throw Error("Poster exceeds 1 MiB.");
  posterBuffer = await readFile(posterPath);
  const valid = extension === ".png" ? posterBuffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : posterBuffer.toString("ascii",0,4) === "RIFF" && posterBuffer.toString("ascii",8,12) === "WEBP";
  if (!valid) throw Error("Poster file signature does not match extension.");
  poster = "/models/gojo-poster" + extension;
}
const config = { enabled: enable, url: "/models/gojo-cinematic.glb", clip: "DomainExpansion", poster, eyeMaterials, credit, source };
const output = resolve(root,"public/models/gojo-cinematic.glb");
await mkdir(dirname(output), { recursive:true });
await writeFile(output,input);
if (posterBuffer) await writeFile(resolve(root,"public"+poster),posterBuffer);
await writeFile(resolve(root,"src/components/intro/character-asset.ts"),"// Generated by scripts/import-gojo.mjs. Visual review is required.\nexport const CHARACTER_ASSET: { enabled: boolean; url: string; clip: string; poster: string; eyeMaterials: string[]; credit: string; source: string } = "+JSON.stringify(config,null,2)+";\n");
console.log("Imported GLB:", input.length, "bytes;", joints.size, "joints;", animatedJoints.size, "animated joints.");
console.log("Structural checks passed. Exact finger pose and visual quality still require human review.");
console.log(localPreview ? "Local renderer enabled. Run npm run dev; keep the generated model and config out of public commits." : enable ? "Renderer enabled. Review in browser before committing or releasing." : "Renderer disabled. Add --enable after review.");

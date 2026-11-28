/**
 * Enable ONLY after the final, cleared and tested model has been added.
 * The removed procedural GLB is intentionally never used as a fallback.
 * See docs/CINEMATIC-INTRO.md for the exact authoring/export contract.
 */
export const CHARACTER_ASSET = {
  enabled: false,
  url: "/models/gojo-cinematic.glb",
  clip: "DomainExpansion",
  poster: "", // Optional approved local WebP/PNG fallback.
  eyeMaterials: [] as string[], // Exact emissive eye material names from the asset.
  credit: "", // Required attribution, including license; displayed when enabled.
  source: "", // Required public attribution URL.
};

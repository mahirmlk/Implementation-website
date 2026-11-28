# Beyond Infinity — cinematic opening

## Latest asset handoff (no Blender required)

The user-supplied Sketchfab GLB was inspected and converted directly outside Blender. The prepared file is delivered separately as `gojo-cinematic.glb`. It is 10,027,336 bytes (~9.56 MiB), contains 22 skinned mesh primitives, 66 original joints and 3 embedded PNG textures. A 2.5-second `DomainExpansion` clip animates 19 original joints (right arm, wrist, fingers and head) with a held final pose. Original mesh and blindfold are retained. Unlit material colors were normalized so black base-color swatches with emissive values do not render incorrectly black in glTF viewers. Per-primitive indices and joint indices were losslessly repacked, unused UVs omitted and weights quantized to normalized 16-bit values.

Original metadata: Satoru Gojo by Godfrey (https://sketchfab.com/godfreywilliamsofficial), CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/), https://sketchfab.com/3d-models/satoru-gojo-1cf90882c2e64074ab62d766ad77d6c4. Modifications: animation, material compatibility, asset repacking. The model is not included in this repository because the original page's redistribution terms could not be independently reconciled. The supplied asset's embedded metadata is not a guarantee of all underlying character rights.

### Local preview

Download the prepared animated GLB from the conversation, then run:
```powershell
npm ci
npm run model:preview -- "$HOME\Downloads\gojo-cinematic.glb"
npm run dev
```

The command checks the GLB, reads attribution from the embedded metadata, copies the file to `public/models/gojo-cinematic.glb` and enables the renderer in the local character-asset configuration. It needs Node.js only. The GLB is gitignored by default. Do not commit the modified configuration without also making a verified, appropriately licensed asset available to the deployment. For a public release, verify distribution rights, include the creator and license, and record modifications.

A software geometry preview was inspected for the approximate crossed-finger pose. It is not a full texture/shader or browser rendering test. Check hand silhouette, clothing intersections, camera framing, reverse scrub and mobile performance. The original model has a blindfold and no separate visible iris material, so no real Six Eyes iris animation is claimed. The previous Blender conversion script is optional and not needed for this asset.

---

# Beyond Infinity — cinematic opening

## What is implemented

A native-scroll, sticky cinematic stage (no scroll hijacking), with one spring-smoothed normalized timeline shared by the stage titles, procedural atmospheric field, progress indicator and optional real-time GLB renderer. The stage reverses when the visitor scrolls upward. It moves from near-black arrival through reveal, Six Eyes, domain expansion and a particle-to-neural-network handoff into the existing research homepage. Escape/Skip bypass the intro, Replay restarts it, session storage remembers completion, and reduced-motion visitors bypass it. Mobile uses the lightweight Canvas 2D alternative. Optional sound is a locally synthesized tone, off by default; no licensed voice clips or external audio are loaded.

The former procedural character, rigid-group animation and manga-panel background have been removed from this implementation. The replacement is **not** another primitive character. Until a cleared, animated asset is delivered, the site intentionally shows an abstract Infinity sigil rather than misrepresenting a placeholder as Gojo. The fallback has no character or hand-pose animation.

## Asset acquisition (not completed)

Potential source to inspect: [Satoru Gojo by Godfrey (SteamySenpai)](https://sketchfab.com/3d-models/satoru-gojo-1cf90882c2e64074ab62d766ad77d6c4), listed as rigged, textured and posed, with CC Attribution. This is a candidate, not an approved or downloaded model. Sketchfab requires authenticated downloads (https://sketchfab.com/developers/download-api). Verify actual mesh quality, skeleton, finger controls, license terms and underlying character IP permission before publishing; a fan-art model license does not necessarily grant rights to the underlying character. Do not scrape viewer files, hotlink assets, purchase without approval, or claim rights without evidence.

## Blender / GLB authoring contract

- Use an authored skinned mesh with anime-accurate face, white hair, blue eyes, tailored black high-collar uniform, natural body proportions, welded/deforming clothing and a detailed right hand.
- Rig with smooth skin weights and individual finger joints; model must face +Z, Y up, with feet on the floor. Export standard glTF 2.0 binary with embedded textures and no external dependencies.
- Create a single baked clip named `DomainExpansion`. The opening pose is relaxed; the hand begins to lift at clip start and reaches the crossed index/middle-finger seal by the end. Remaining fingers curl naturally; avoid hand/body intersection. Hold the final pose briefly. Include subtle hair, cloth, head and eye motion in the clip where appropriate. Author eye highlights in the material or texture, not as a generic point-light overlay. Confirm the right-hand gesture with visual reference.
- Export at a target of <= 5 MB, preferably <= 2 MB; 1K/2K textures, sensible polygon count and standard glTF materials. The current loader supports ordinary GLB; compressed Draco/KTX2 files require explicit decoder configuration before enabling. No unverified animation retargeting or bone-name guessing.
- Save as `public/models/gojo-cinematic.glb`. Record author, source URL, license and permission for public website distribution in this document. Set the credit (including license) and source URL in `src/components/intro/character-asset.ts` and change enabled to true only after visual review.
- The renderer verifies that the file has a skinned mesh and the named animation clip; it normalizes height, scrubs the clip using scroll progress and positions the cinematic camera. It falls back on load error, context loss or a 10-second loading timeout. This structural check is not a visual quality check.
- Review desktop/mobile framing, exact finger pose, clipping, material appearance and backward scrubbing in browser. Mobile currently uses the non-character fallback; for a character fallback, supply an approved optimized poster or scroll-scrubbed frame sequence as a separate enhancement.

## Verification

Run `npm ci`, `npm run lint`, `npm run build`, `npm run test:intro`. Then run `npm run dev` and inspect the opening at desktop and mobile sizes.

Acceptance checks:
1. On a fresh session, the first view is near-black, with a visible skip control. Mouse wheel, touch, Page Down and Space scroll naturally; stage pins while the timeline advances. Reverse scroll restores previous stages.
2. At 15%, 35%, 55%, 80% the five stage labels update; progress bar reflects the actual smoothed timeline. At the end, the original home is reachable without a forced timer or scroll lock.
3. Skip and Escape reach the homepage and move focus there; Replay starts at top. Refresh after completing/skip bypasses the intro for this session; a fresh session shows it again. Hash/deep links bypass; reduced-motion bypasses.
4. Audio is off on initial load; toggle works only after explicit interaction and closes when intro unmounts. No autoplay.
5. Simulate a missing or invalid GLB, WebGL disabled, and slow loading: abstract fallback remains navigable; no blocked portfolio.
6. After adding the final asset: verify full reveal, camera close-up, exact crossed-finger pose, reverse playback, color/lighting, no visible puppet-like joints or deformation artifacts, and stable rendering. Measure performance on real devices before release.

## Importing the final asset

Use the official download on the candidate page. The creator lists Blender, FBX, OBJ and MTL source files and explains how to reset the rig to a T-pose. Downloads require an authenticated account: https://sketchfab.com/developers/download-api/downloading-models. This project has not downloaded that model, verified its finger skeleton or obtained distribution permission.

After authoring the baked animation and confirming rights, run:

```bash
npm run model:import -- ./gojo-cinematic.glb --credit "Artist / license" --source https://example.com/asset --rights-confirmed --poster ./gojo-poster.webp --eyes Iris_L,Iris_R
```

Replace the example URL, credit and eye names with actual asset metadata. Omit optional poster and eye names if not supplied. Import validates GLB framing, embedded buffers/images, skinned primitives, at least 15 joints, animated joint rotations, positive clip duration, supported compression, and size. This does not verify pose quality or licensing. Once reviewed, rerun with `--enable`. Do not commit a model without permission to redistribute its bytes in this repository.

The optional local poster is a lightweight mobile/error fallback and does not animate individual fingers. The new procedural WebGL background uses a scroll-driven radial lensing approximation, rays and glow with CSS/Canvas fallback. Optional eye materials use named, isolated material instances to avoid changing unrelated clothing or skin. This is not physically accurate refraction or full depth-of-field post-processing.

## Scope and pending work

This branch delivers the cinematic framework and removes the previous procedural art. It deliberately does not claim the final character is complete. Asset acquisition, custom Blender rig/clip validation, actual eye-material selection, true 3D refraction/bloom/depth-of-field, and the final mobile poster remain dependent on a reviewed asset and browser validation. Shader and poster integration and an asset-import CLI have been added; no model or poster bytes were available. The existing Next.js static-export and Framer Motion stack is retained; there is no new backend or dependency installation. The project already includes R3F/Three/GSAP; GSAP is not needed for this timeline and is left installed to avoid unnecessary dependency/lockfile changes.

## User-supplied original Blender archive

The uploaded `satoru-gojo.zip` contains a Blender 3.6 source, three hair maps, a named `Satoru Gojo Rig`, and individually named right-hand finger bones (confirmed by inspecting the source's binary SDNA records). The saved right hand is lowered and the file contains a mask mesh; no dedicated visible iris material or baked DomainExpansion action was found. This conversion intentionally preserves the original mesh, clothing, face and mask. It authors a first-pass crossed-finger pose on the existing rig, not an artist-validated exact recreation.

The archive does not contain a license document; verify the original download page and distribution rights before using `--rights-confirmed`. Do not use example credits as actual attribution. The Blender runtime is not installed in the current editing environment and its download was blocked, so the following converter has not been executed on the uploaded asset. No GLB or asset bytes have been committed yet.

Install Blender 4.2+ locally and run from the repository root (use the real artist credit and source URL):

```powershell
$env:BLENDER_BIN = 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe'
npm run model:prepare -- 'C:\path\to\satoru-gojo.zip' --credit 'ACTUAL ARTIST / LICENSE' --source 'ACTUAL HTTPS SOURCE URL' --rights-confirmed --enable
npm run dev
```

The command extracts the source, relinks the supplied hair maps, retains the existing rig, creates the three-key pose animation, exports an embedded GLB, validates the GLB and updates the runtime configuration. If a texture is missing, export fails, or the asset exceeds the import limit, the process fails visibly instead of enabling a broken model. Remove `--enable` to import without displaying. Check textures, material compatibility, mask/face appearance, orientation, animation silhouette and clipping in the browser, then run the build and commit the generated model/config only if redistribution is permitted. The optional poster and real visible eye effect are not included in this archive.

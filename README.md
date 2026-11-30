# Yog Photography — The Book of Life

Interactive 3D pop-up Indian wedding album built with **Three.js**, **GSAP**, and **Vite**.

This phase implements:
- Closed cloth-bound physical wedding album resting on a dark wooden table in a warmly lit, softly defocused Indian living room.
- Spine-hinged album opening animation (`1.5s`).
- **Chapter 01: The Wedding** — multi-layer Indian mandap pop-up with collapsible box-fold stage, stepped staircases, balustrades, four architectural pillars, marigold garlands, flower urns, staggered die-cut photographic cutouts, and mounted flat photographs.
- **Chapter 02: Before Forever** — minimal pre-wedding garden spread proving the reusable data-driven pop-up and page-curl engine.

All human cutouts and wedding photographs currently use clearly labelled procedural placeholders. No fabricated or stock client photos are included.

---

## Quick Start (macOS / Windows / Linux)

Requires **Node.js 20+** (verified on Node.js v26.13.1 / npm 11.20.0).

```sh
npm install
npm run dev
```

Open the local Vite preview URL (default: `http://localhost:5173/`).

To test on a phone over your local Wi-Fi network:

```sh
npm run dev -- --host 0.0.0.0
```

Other scripts:

```sh
npm test          # Dependency-free Node tests for page-curl, linkage & timing math
npm run build     # Production Vite bundle in dist/
npm run preview   # Serve the production build locally
```

---

## Controls & Interactions

- **Open Album**: Click or tap the album cover or **Open the album** button.
- **Autoplay**: Starts automatically after opening (`autoInterval: 2.5s`, configurable 2–3s). Pauses on mouse hover over the album, photo inspection, page dragging, manual navigation, hidden browser tab, or when the album leaves the visible viewport. Resumes `3s` after interaction ends unless manually paused. Stops cleanly at the last spread and reveals **View again**.
- **Manual Page Turn**:
  - Click **Previous (`←`)** / **Next (`→`)** or press `ArrowLeft` / `ArrowRight` (`Space` toggles play/pause).
  - Drag the **lower-right** page corner left to turn forward, or the **lower-left** page corner right to turn back. Releasing before the threshold smoothly restores the spread; releasing past it completes the turn.
  - Swipe left or right on touchscreens.
- **Photograph & Cutout Inspection**: Hover over any flat print or standing cutout to gently lift it and deepen its contact shadow. Click or tap to transition the camera into close-up inspection with its caption. Click outside, press `Escape`, or click `×` to return.
- **Accessibility & Preferences**: Top-right bar provides **Sound off/on** (muted by default), **Reduce motion** (also honours OS `prefers-reduced-motion`, replacing page curls with short fades and disabling autoplay/drift), and **Fullscreen**.

---

## Architecture Overview

```text
yog-3d-album/
├── index.html              # Minimal floating editorial UI shell
├── package.json            # Dependencies (three, gsap, vite) & scripts
├── public/assets/          # Drop approved studio photography, PBR textures & audio here
├── src/
│   ├── config.js           # Central SETTINGS, ASSETS, ASSET_MANIFEST, and SPREADS data
│   ├── math.js             # Constant-arc-length curl, box/parallel linkage kinematics, turn timeline
│   ├── textures.js         # Procedural PBR paper/wood/cloth/room, PMREM env, alpha-grid contour extractor
│   ├── book.js             # Physical album geometry, reusable pop-up layer engine, curling leaf mesh
│   ├── main.js             # WebGL renderer, warm lighting, responsive camera, autoplay & interactions
│   └── style.css           # Full-bleed responsive editorial layout
└── test/
    └── math.test.js        # Numerical & kinematic unit tests
```

### Geometry & Folding Mechanics
- **Physical Book**: Constructed from thick cloth-bound covers (`coverThickness: 0.085`), a capped D-profile rounded spine with raised binding ribs and woven brass headbands, 14 stepped ivory/parchment page-stack laminae, and subdivided active pages following `gutterDip(x, W)` to form an authentic bound central valley.
- **Reusable Data-Driven Pop-Up Engine**: Every layer in `SPREADS` declares `id`, `type`, `asset`, `size`, `hinge`, `hingeAxis`, `parent`, `fold`, `startDelay`, `duration`, `finalAngle`, `thickness`, `depth`, `interactive`, `label`, and `caption`.
  - `hinge`: Crease rotation about `x` or `y`.
  - `v-fold`: Coupled crease fold + lateral fan yaw.
  - `parallel`: Four-bar parallelogram rise (`parallelLinkage`) for staircases/risers.
  - `box`: Collapsible 4-wall stage (`boxFoldKinematics`) that shears flat at `t = 0` and squares to 90° at `t = 1`, carrying child layers (`parent: 'base'`).
  - `floating`: Canopy elevation synchronized with rising pillar tips (`sin(π/2 · t)`), preventing roof-pillar collisions mid-unfold.
- **Photographic Die-Cut Cards**: Alpha-dilated crisp white border around actual opaque pixels + pixel-boundary 3D perimeter cardstock extrusion (`buildCardEdgeGeometry`) in 1 draw call per cutout — preserving concave contours and gaps between multi-person heads with zero white bridging, plus folded cardstock base tabs and rear easel props.
- **Realistic Page Curl**: Segmented `BoxGeometry` (`56×1×10` desktop, `28×1×5` mobile) deformed by numerical midpoint integration of a quadratic tangent curvature profile (`curlPoint`), conserving exact page width and uniform sheet thickness while supporting diagonal corner peel during manual drag. Reverse underside textures are rotated 180° to align seamlessly with the destination left page.

---

## Asset Replacement Guide (`src/config.js`)

Place approved files inside `public/assets/` and set their paths in `ASSETS` inside `src/config.js` (for example `couple: '/assets/wedding-couple.png'`). Empty strings (`''`) automatically render clearly labelled placeholders.

| Config Key | Expected Filename (`public/assets/`) | Recommended Specification |
|---|---|---|
| `couple` | `wedding-couple.png` | Transparent PNG, full bodies/feet, 1600–2400 px tall |
| `familyBack` | `wedding-family-back.png` | Transparent PNG group cutout, 2000–3000 px wide |
| `familyLeft` | `wedding-family-left.png` | Transparent PNG cutout, 1600–2400 px tall |
| `familyRight` | `wedding-family-right.png` | Transparent PNG cutout, 1600–2400 px tall |
| `weddingLeft` | `wedding-photo-left.jpg` | Horizontal 3:2 ceremony photo, 2000–2400 px wide |
| `weddingRight` | `wedding-photo-right.jpg` | Horizontal 3:2 candid photo, 2000–2400 px wide |
| `room` | `room-warm.jpg` | Defocused warm Indian living room, 1920×1080 or 2560×1440 |
| `paper` | `paper-albedo.jpg` | Seamless matte warm ivory handmade paper, 1024×1024 |
| `paperNormal` | `paper-normal.png` | Subtle tangent-space paper grain normal map, 1024×1024 |
| `wood` | `wood-albedo.jpg` | Seamless dark Indian walnut/teak wood, 1024–2048 px |
| `gardenCouple` | `garden-couple.png` | Transparent PNG pre-wedding couple cutout |
| `preweddingLeft` | `garden-left.jpg` | Horizontal 3:2 pre-wedding photo |
| `preweddingRight` | `garden-right.jpg` | Horizontal 3:2 pre-wedding photo |
| `rustle` | `page-rustle.mp3` | Short licensed paper-turn sound effect |
| `fold` | `paper-fold.mp3` | Short licensed paper-fold sound effect |

---

## Known Approximations & Limits

- **Pop-up Kinematics**: Uses synchronized kinematic linkages (`boxFoldKinematics`, `parallelLinkage`, `hinge`, `v-fold`) rather than a rigid-body constraint solver; future complex custom folds should be visually verified at 25%/50%/75% progress.
- **Depth of Field**: Post-processing DoF is disabled by default (`SETTINGS.depthOfField: false`) to preserve crisp photographic sharpness and 60 FPS across laptops and mobile; environmental depth is achieved via the defocused living room backdrop and warm atmospheric lighting.
- **Placeholder Artwork**: All 15 external asset slots are currently empty in `public/assets/`, so labelled procedural silhouettes, placeholder prints, and procedural PBR paper/wood/room textures are active until studio assets are dropped in.

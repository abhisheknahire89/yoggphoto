/**
 * Physical 3D wedding album construction, data-driven pop-up engineering engine,
 * extruded die-cut photographic cards, and constant-arc-length curling page mesh.
 */

import * as THREE from 'three';
import { SETTINGS as S, SPREADS } from './config.js';
import {
  curlPoint,
  layerProgress,
  turnAt,
  parallelLinkage,
  boxFoldKinematics,
  gutterDip,
  clamp,
  smooth,
  smoother,
  mechanicalEaseOut
} from './math.js';
import {
  paper,
  loadWalnutTablePBR,
  loadLeatherCoverPBR,
  pageBlockEdgePBR,
  loadBlurredInteriorRoom,
  contactShadow,
  papercraftTextures,
  loadOptional,
  photoAsset,
  cutAsset,
  pageArtwork,
  printedPage
} from './textures.js';

const W = S.pageWidth;
const D = S.pageDepth;
const T = S.pageThickness;
const STACK_H = S.stackThickness;
const COVER_H = S.coverThickness;
const OVERHANG = S.coverOverhang;

function makeGroup(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function makeBox(parent, w, h, d, x, y, z, mat, castShadow = true, receiveShadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Creates a subdivided page surface geometry that dips smoothly into the central spine gutter
 * (`gutterDip`), giving open spreads authentic bound-book curvature instead of flat boards.
 */
function makeCurvedPageGeometry(width, thickness, depth, side, segX = 24) {
  const geo = new THREE.BoxGeometry(width, thickness, depth, segX, 1, 1);
  geo.translate(side === 'left' ? -width / 2 : width / 2, -thickness / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const dip = gutterDip(Math.abs(x), width);
    pos.setY(i, y + dip);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a rounded-corner, chamfered/bevelled hardcover album board (`ExtrudeGeometry`)
 * spanning `x ∈ [0, w]`, `y ∈ [0, h]`, `z ∈ [-d/2, +d/2]`.
 *
 * When `separateTopFace === true` (front cover), assigns materialIndex 0 strictly to the
 * top flat cap with normalized `[0..1, 0..1]` UVs for the debossed leather + metallic gold
 * foil master maps, and materialIndex 1 to the rounded bevels, edges, and underside with
 * continuous real-world tiling leather UVs (zero seam, zero z-fighting).
 */
function makeBevelledCoverGeometry(w, h, d, cornerR = 0.09, bevel = 0.015, separateTopFace = false) {
  const bx = bevel;
  const x0 = bx;
  const x1 = w - bx;
  const y0 = -(d / 2 - bx);
  const y1 = d / 2 - bx;
  const rOut = Math.max(0.01, cornerR - bx);
  const rSpine = Math.max(0.006, 0.018 - bx * 0.5);

  const shape = new THREE.Shape();
  shape.moveTo(x0 + rSpine, y0);
  shape.lineTo(x1 - rOut, y0);
  shape.quadraticCurveTo(x1, y0, x1, y0 + rOut);
  shape.lineTo(x1, y1 - rOut);
  shape.quadraticCurveTo(x1, y1, x1 - rOut, y1);
  shape.lineTo(x0 + rSpine, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - rSpine);
  shape.lineTo(x0, y0 + rSpine);
  shape.quadraticCurveTo(x0, y0, x0 + rSpine, y0);

  const bodyH = Math.max(0.008, h - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: bodyH,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: 0,
    bevelSegments: 5,
    curveSegments: 12
  });

  // Shift extrusion Z from [-bevel .. bodyH + bevel] to [0 .. h], then rotate into XZ plane (+Y up)
  geo.translate(0, 0, bevel);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const leatherTileScale = 1 / 2.55; // Matches front cover real-world leather pebble scale

  if (separateTopFace) {
    // Rebuild material groups so ONLY top flat face (normal.y > 0.94 && y near h) uses mat 0 (front master PBR)
    // and all bevels, side walls, and underside use mat 1 (continuous binding leather PBR).
    geo.clearGroups();
    const triCount = pos.count / 3;
    let runStart = 0;
    let runMat = -1;

    for (let t = 0; t < triCount; t++) {
      const i0 = t * 3;
      const ny = (norm.getY(i0) + norm.getY(i0 + 1) + norm.getY(i0 + 2)) / 3;
      const py = (pos.getY(i0) + pos.getY(i0 + 1) + pos.getY(i0 + 2)) / 3;
      const isTopCap = ny > 0.96 && py > h - bevel * 0.35;
      const matIdx = isTopCap ? 0 : 1;

      for (let k = 0; k < 3; k++) {
        const vi = i0 + k;
        const vx = pos.getX(vi);
        const vy = pos.getY(vi);
        const vz = pos.getZ(vi);
        if (isTopCap) {
          // Exact [0..1] UVs matching drawCoverFoilArtwork (+X right, -Z top of cover)
          uv.setXY(vi, clamp(vx / w, 0, 1), clamp(1 - (vz + d / 2) / d, 0, 1));
        } else {
          // Seamless world-scale box projection along bevels & edges (no stretching!)
          const anx = Math.abs(norm.getX(vi));
          const anz = Math.abs(norm.getZ(vi));
          if (anx > 0.6) {
            uv.setXY(vi, (vz + d / 2) * leatherTileScale, vy * leatherTileScale * 2.2);
          } else if (anz > 0.6) {
            uv.setXY(vi, vx * leatherTileScale, vy * leatherTileScale * 2.2);
          } else {
            uv.setXY(vi, vx * leatherTileScale, (vz + d / 2) * leatherTileScale);
          }
        }
      }

      if (matIdx !== runMat) {
        if (runMat !== -1) {
          geo.addGroup(runStart * 3, (t - runStart) * 3, runMat);
        }
        runStart = t;
        runMat = matIdx;
      }
    }
    if (runMat !== -1) {
      geo.addGroup(runStart * 3, (triCount - runStart) * 3, runMat);
    }
  } else {
    // Single-material bevelled board (back cover): seamless world-scale leather UVs everywhere
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const anx = Math.abs(norm.getX(i));
      const anz = Math.abs(norm.getZ(i));
      if (anx > 0.6) {
        uv.setXY(i, (vz + d / 2) * leatherTileScale, vy * leatherTileScale * 2.2);
      } else if (anz > 0.6) {
        uv.setXY(i, vx * leatherTileScale, vy * leatherTileScale * 2.2);
      } else {
        uv.setXY(i, vx * leatherTileScale, (vz + d / 2) * leatherTileScale);
      }
    }
  }

  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds a slightly bowed bound page block (not a rigid box).
 * - Fills the full `height` along outer edges so the closed cover sits flush with zero air gap.
 * - Bows organically along the fore-edge and head/tail with fine horizontal sheet micro-undulation.
 * - Gently recesses near the central spine (`u → 0`) on the upper vertices so open curved gutter
 *   pages (`gutterDip`) settle cleanly over the block without clipping.
 */
function makeBowedPageBlockGeometry(width, height, depth, side, segX = 16, segY = 12, segZ = 10) {
  const geo = new THREE.BoxGeometry(width, height, depth, segX, segY, segZ);
  const sign = side === 'left' ? -1 : 1;
  geo.translate(sign * (width / 2), height / 2, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const u = clamp(Math.abs(x) / width, 0, 1);      // 0 at spine, 1 at fore-edge
    const v = clamp(y / height, 0, 1);               // 0 at bottom cover, 1 at top cover
    const wNorm = clamp(z / (depth / 2), -1, 1);

    // Subtle organic bound-book bow along mid-stack height
    const bowEnv = Math.sin(v * Math.PI);
    const ripple = Math.sin(v * 27.0 + wNorm * 1.5) * 0.0024 + Math.sin(v * 61.0) * 0.0014;

    const dx = sign * (0.030 * bowEnv * u * u + ripple * u);
    const dz = wNorm * (0.015 * bowEnv * (0.35 + 0.65 * u) + ripple * 0.6);

    // Subtle spine-gutter relief on upper face near x=0 so open curved pages never clip
    const gutterRelief = Math.min(0, gutterDip(u * width, width) - 0.014);
    const dy = gutterRelief * Math.pow(v, 2.2);

    pos.setXYZ(i, x + dx, Math.max(0.001, y + dy), z + dz);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an exact pixel-boundary extruded 3D cardstock edge ribbon from the alpha grid
 * of a die-cut photograph. Tracks every concave notch, gap between heads/arms, and
 * multi-person contour cleanly in a single BufferGeometry (1 draw call, zero bridging).
 */
function buildCardEdgeGeometry(alphaGrid, width, height, thickness) {
  const { gridW, gridH, solid } = alphaGrid;
  const positions = [];
  const normals = [];
  const halfT = thickness / 2;
  const cellW = width / gridW;
  const cellH = height / gridH;

  const pushQuad = (x0, y0, x1, y1, nx, ny) => {
    // Two triangles spanning z = -halfT .. +halfT
    positions.push(
      x0, y0, -halfT,  x1, y1, -halfT,  x1, y1, halfT,
      x0, y0, -halfT,  x1, y1, halfT,   x0, y0, halfT
    );
    for (let k = 0; k < 6; k++) {
      normals.push(nx, ny, 0);
    }
  };

  for (let gy = 0; gy < gridH; gy++) {
    const yTop = height - gy * cellH;
    const yBot = yTop - cellH;
    for (let gx = 0; gx < gridW; gx++) {
      if (!solid[gy * gridW + gx]) continue;
      const xL = -width / 2 + gx * cellW;
      const xR = xL + cellW;

      // Left boundary
      if (gx === 0 || !solid[gy * gridW + (gx - 1)]) {
        pushQuad(xL, yBot, xL, yTop, -1, 0);
      }
      // Right boundary
      if (gx === gridW - 1 || !solid[gy * gridW + (gx + 1)]) {
        pushQuad(xR, yTop, xR, yBot, 1, 0);
      }
      // Top boundary
      if (gy === 0 || !solid[(gy - 1) * gridW + gx]) {
        pushQuad(xL, yTop, xR, yTop, 0, 1);
      }
      // Bottom boundary
      if (gy === gridH - 1 || !solid[(gy + 1) * gridW + gx]) {
        pushQuad(xR, yBot, xL, yBot, 0, -1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

/**
 * Helper to batch repeated small meshes (e.g. marigold flowers, scallops) into one InstancedMesh.
 */
function addInstanced(parent, geo, mat, transforms, castShadow = true, receiveShadow = false) {
  if (!transforms.length) return null;
  const inst = new THREE.InstancedMesh(geo, mat, transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((tr, idx) => {
    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(tr.rx || 0, tr.ry || 0, tr.rz || 0);
    dummy.scale.set(tr.sx ?? 1, tr.sy ?? 1, tr.sz ?? 1);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  parent.add(inst);
  return inst;
}

export async function createBook(scene, renderer, mobile, liteMode = false) {
  const useLowRes = mobile || liteMode;

  // 1. Load or generate shared PBR textures (2K CC0 on desktop, 1K on mobile/liteMode)
  const procPaper = paper(renderer);
  const [paperAlbedoOpt, paperNormalOpt, walnutPBR, leatherPBR, roomTex] = await Promise.all([
    loadOptional('paper', renderer, true),
    loadOptional('paperNormal', renderer, false),
    loadWalnutTablePBR(renderer, useLowRes),
    loadLeatherCoverPBR(renderer, useLowRes),
    loadBlurredInteriorRoom(renderer, useLowRes)
  ]);

  const paperAlbedo = paperAlbedoOpt || procPaper.color;
  const paperNormal = paperNormalOpt || procPaper.normal;
  const pageEdgePBR = pageBlockEdgePBR(renderer, useLowRes);
  const shadowTex = contactShadow(renderer);
  const craftTex = papercraftTextures(renderer);

  // Shared ultra-matte paper & printed cardstock materials (ZERO plastic sheen!)
  const makePageMat = (map = paperAlbedo) =>
    new THREE.MeshStandardMaterial({
      map,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.985,
      metalness: 0.0,
      envMapIntensity: 0.12
    });

  const makeCardMat = (color, roughness = 0.97) =>
    new THREE.MeshStandardMaterial({
      color,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness,
      metalness: 0.0,
      envMapIntensity: 0.12
    });

  const makePrintedMat = (map, alphaTest = 0) =>
    new THREE.MeshStandardMaterial({
      map,
      normalMap: paperNormal,
      normalScale: new THREE.Vector2(0.10, 0.10),
      alphaTest,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.12,
      side: THREE.FrontSide
    });

  /**
   * Builds a thin (~1 mm) flat printed paper card, optionally alpha die-cut with accurate
   * silhouette shadow casting (`customDepthMaterial`).
   */
  const CARD_THIN = 0.010; // ~1 mm physical cardstock thickness
  const makeFlatPrintedCard = (parent, w, h, map, x, y, z, alphaCut = false, thick = CARD_THIN) => {
    const g = makeGroup(parent, x, y, z);
    if (!alphaCut) {
      const faceMat = makePrintedMat(map, 0);
      const edgeMat = matCream;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, thick),
        [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
      return g;
    }

    const frontMat = makePrintedMat(map, 0.45);
    const backMat = new THREE.MeshStandardMaterial({
      map,
      color: '#ede2cb',
      alphaTest: 0.45,
      roughness: 0.97,
      metalness: 0.0,
      envMapIntensity: 0.10
    });
    const depthMat = new THREE.MeshDepthMaterial({
      map,
      alphaTest: 0.45,
      depthPacking: THREE.RGBADepthPacking
    });

    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frontMat);
    front.position.z = thick / 2;
    front.castShadow = true;
    front.receiveShadow = true;
    front.customDepthMaterial = depthMat;
    g.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), backMat);
    back.rotation.y = Math.PI;
    back.position.z = -thick / 2;
    back.castShadow = true;
    back.receiveShadow = true;
    back.customDepthMaterial = depthMat;
    g.add(back);
    return g;
  };

  const matIvory = makeCardMat('#f0e5ce', 0.98);
  const matCream = makeCardMat('#f7f0e1', 0.97);
  const matEdgeDark = makeCardMat('#c7b28e', 0.98);
  const matEdgeMid = makeCardMat('#dfd0b2', 0.98);
  const matWoodTrim = makeCardMat('#96643f', 0.94);
  const matTerracotta = makeCardMat('#9c442d', 0.95);
  const matLeaf = makeCardMat('#566d3e', 0.95);
  const matBrass = new THREE.MeshStandardMaterial({
    color: '#c9a05a',
    roughness: 0.48,
    metalness: 0.45,
    envMapIntensity: 0.85
  });

  // Real CC0 Leather Binding (spine, raised bands, bevelled edges, back cover)
  const leatherBindingOpts = {
    map: leatherPBR.bindingMap,
    normalMap: leatherPBR.bindingNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: leatherPBR.isRealPBR ? 1.0 : 0.88,
    metalness: 0.0,
    color: leatherPBR.isRealPBR ? '#cfa89a' : '#ffffff',
    envMapIntensity: 0.85
  };
  if (leatherPBR.bindingRoughness) leatherBindingOpts.roughnessMap = leatherPBR.bindingRoughness;
  const matCoverLeather = new THREE.MeshStandardMaterial(leatherBindingOpts);

  // Real CC0 Leather Front Cover + Debossed Tangent Normal + True Metallic Gold Foil (metalness 1.0)
  const leatherFrontOpts = {
    map: leatherPBR.frontMap,
    normalMap: leatherPBR.frontNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: leatherPBR.isRealPBR ? 1.0 : 0.84,
    metalness: leatherPBR.isRealPBR ? 1.0 : 0.06,
    envMapIntensity: 1.35
  };
  if (leatherPBR.frontRoughness) leatherFrontOpts.roughnessMap = leatherPBR.frontRoughness;
  if (leatherPBR.frontMetalness) leatherFrontOpts.metalnessMap = leatherPBR.frontMetalness;
  const matCoverFront = new THREE.MeshStandardMaterial(leatherFrontOpts);

  // Uneven off-white stacked paper-block edge PBR material
  const matPageBlockEdge = new THREE.MeshStandardMaterial({
    map: pageEdgePBR.map,
    normalMap: pageEdgePBR.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: pageEdgePBR.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.22
  });

  const matEndpaper = makeCardMat('#ebe0ca', 0.98);

  const makeShadowPlane = (parent, w, d, x, y, z, opacity = 0.42) => {
    const mat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity,
      depthWrite: false
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // 2. Environment: Real CC0 Dark Walnut Tabletop + Blurred Real Interior Photo Backdrop
  const tableMat = new THREE.MeshStandardMaterial({
    map: walnutPBR.map,
    normalMap: walnutPBR.normalMap,
    normalScale: new THREE.Vector2(walnutPBR.isRealPBR ? 0.58 : 0.30, walnutPBR.isRealPBR ? 0.58 : 0.30),
    roughnessMap: walnutPBR.roughnessMap,
    roughness: walnutPBR.isRealPBR ? 0.92 : 0.84,
    metalness: 0.02,
    color: walnutPBR.isRealPBR ? '#8d735e' : '#ffffff',
    envMapIntensity: 0.65
  });
  // Realistic tabletop depth: extends off-screen in front, ends behind the album
  // so the blurred real interior room photograph fills the upper background!
  const table = new THREE.Mesh(new THREE.BoxGeometry(28, 0.55, 14.2), tableMat);
  table.position.set(0, -0.275, 3.45); // rear edge at z = -3.65, front edge at z = +10.55
  table.receiveShadow = true;
  scene.add(table);

  // Blurred real interior lounge photograph behind the walnut table (harmonized with HDRI)
  const backdropGeo = new THREE.PlaneGeometry(34, 19.125);
  const backdropMat = new THREE.MeshBasicMaterial({
    map: roomTex,
    toneMapped: true,
    fog: false
  });
  const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
  backdrop.position.set(0, 3.15, -7.2);
  scene.add(backdrop);

  // 3. Physical Wedding Album Construction
  // Table surface is y = 0. Page surface of open book is y = PAGE_Y.
  const root = makeGroup(scene, 0, 0, 0);
  const PAGE_Y = COVER_H + STACK_H;

  // Soft grounded contact shadows under the album on the dark walnut tabletop
  const closedTableShadow = makeShadowPlane(root, W + 1.05, D + 1.05, W / 2 + 0.14, 0.003, 0.08, 0.72);
  const openTableShadow = makeShadowPlane(root, W * 2 + 1.20, D + 1.08, 0.04, 0.003, 0.08, 0.60);
  openTableShadow.visible = false;

  // Back Cover (bevelled rounded-corner hardcover board overhanging the page block)
  const coverW = W + OVERHANG;
  const coverD = D + OVERHANG * 2;
  const coverBevel = 0.015;
  const coverCornerR = 0.092;

  const backCoverGeo = makeBevelledCoverGeometry(coverW, COVER_H, coverD, coverCornerR, coverBevel, false);
  const backCover = new THREE.Mesh(backCoverGeo, matCoverLeather);
  backCover.position.set(-0.02, 0, 0);
  backCover.castShadow = true;
  backCover.receiveShadow = true;
  root.add(backCover);

  // Subtle inner endpaper lining on back cover
  makeBox(root, W + 0.04, 0.006, D + 0.06, W / 2, COVER_H + 0.003, 0, matEndpaper, false, true);

  // Curved Rounded Leather Spine (sleek elliptical leather wrap hugging the thinner album profile,
  // with subtle raised horizontal binding bands and recessed silk-and-gold headbands)
  const spineGroup = makeGroup(root, 0, 0, 0);
  const totalClosedH = STACK_H + COVER_H * 2;
  const spineHalfH = totalClosedH * 0.50;
  const spineBulge = totalClosedH * 0.30; // Refined, realistic shallow spine arch (not a bulky half-cylinder)
  const spineCenterY = spineHalfH;

  // Hollow-ended curved leather spine shell along -X so head & tail show realistic overhanging bookbinding depth
  const spineShape = new THREE.Shape();
  spineShape.moveTo(0.02, -spineHalfH);
  spineShape.absellipse(0.02, 0, spineBulge, spineHalfH, -Math.PI / 2, Math.PI / 2, true, 0);
  spineShape.lineTo(0.02, spineHalfH - COVER_H * 0.55);
  spineShape.absellipse(0.02, 0, Math.max(0.02, spineBulge - 0.032), Math.max(0.02, spineHalfH - COVER_H * 0.55), Math.PI / 2, -Math.PI / 2, false, 0);
  spineShape.closePath();

  const spineGeo = new THREE.ExtrudeGeometry(spineShape, {
    depth: coverD - 0.022,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.008,
    bevelSegments: 4,
    curveSegments: 22
  });
  spineGeo.translate(0, 0, -(coverD - 0.022) / 2);
  // Scale spine UVs cleanly to match cover board real-world leather pebble scale
  const sUv = spineGeo.attributes.uv;
  for (let i = 0; i < sUv.count; i++) {
    sUv.setXY(i, sUv.getX(i) * 0.42, sUv.getY(i) * 0.42);
  }
  sUv.needsUpdate = true;
  const closedSpine = new THREE.Mesh(spineGeo, matCoverLeather);
  closedSpine.position.set(-0.01, spineCenterY, 0);
  closedSpine.castShadow = true;
  closedSpine.receiveShadow = true;
  spineGroup.add(closedSpine);

  // Inner dark recessed spine backing behind the page block so the hollow arch reads cleanly from the tail end
  const spineBacking = makeBox(spineGroup, 0.032, STACK_H + 0.012, D - 0.01, 0.005, spineCenterY, 0, matEdgeDark, false, true);
  spineBacking.castShadow = false;

  // 5 subtle raised leather spine bands (low-profile sculpted bookbinder hubs hugging the elliptical spine)
  for (const rz of [-D * 0.36, -D * 0.18, 0, D * 0.18, D * 0.36]) {
    const ribGeo = new THREE.TorusGeometry(spineHalfH + 0.003, 0.0075, 10, 22, Math.PI);
    ribGeo.rotateY(Math.PI / 2);
    ribGeo.rotateX(Math.PI / 2);
    const rib = new THREE.Mesh(ribGeo, matCoverLeather);
    rib.scale.set(spineBulge / spineHalfH, 1.0, 1.45);
    rib.position.set(0.008, spineCenterY, rz);
    rib.castShadow = true;
    rib.receiveShadow = true;
    spineGroup.add(rib);
  }

  // Woven silk-and-gold bookbinding headbands tucked neatly inside the head & tail of the spine arch
  for (const hz of [-D / 2 + 0.004, D / 2 - 0.004]) {
    makeBox(spineGroup, 0.042, 0.028, 0.020, 0.004, COVER_H + STACK_H - 0.014, hz, matBrass, false, true);
    makeBox(spineGroup, 0.042, 0.024, 0.020, 0.004, COVER_H + 0.012, hz, matBrass, false, true);
  }

  // Flat open spine cradle (visible smoothly once cover opens past horizontal)
  const openSpine = makeBox(root, 0.34, COVER_H, coverD, 0, COVER_H / 2, 0, matCoverLeather, true, true);
  openSpine.visible = false;

  // Central dark binding gutter channel beneath the deeper curved page valley
  const gutterStrip = makeBox(root, 0.12, 0.010, D + 0.02, 0, PAGE_Y - 0.104, 0, matEdgeDark, false, true);
  gutterStrip.visible = false;

  // Left & Right Slightly Bowed Bound Page Blocks (recessed cleanly under cover overhang,
  // full height along outer edges when closed, uneven off-white stacked paper edge PBR maps)
  const rightStack = makeGroup(root, 0, COVER_H, 0);
  const leftStack = makeGroup(root, 0, COVER_H, 0);
  const blockSegX = liteMode ? 8 : mobile ? 12 : 16;
  const blockSegY = liteMode ? 6 : mobile ? 8 : 12;
  const blockSegZ = liteMode ? 6 : mobile ? 8 : 10;

  const pageBlockMats = [
    matPageBlockEdge, // +X fore-edge (right stack)
    matPageBlockEdge, // -X fore-edge (left stack)
    matIvory,         // +Y top (covered by active curved spread or closed lid)
    matIvory,         // -Y bottom (resting on endpaper)
    matPageBlockEdge, // +Z tail edge
    matPageBlockEdge  // -Z head edge
  ];

  const rightBlockGeo = makeBowedPageBlockGeometry(W - 0.015, STACK_H, D - 0.015, 'right', blockSegX, blockSegY, blockSegZ);
  const rightBlockMesh = new THREE.Mesh(rightBlockGeo, pageBlockMats);
  rightBlockMesh.castShadow = true;
  rightBlockMesh.receiveShadow = true;
  rightStack.add(rightBlockMesh);

  const leftBlockGeo = makeBowedPageBlockGeometry(W - 0.015, STACK_H, D - 0.015, 'left', blockSegX, blockSegY, blockSegZ);
  const leftBlockMesh = new THREE.Mesh(leftBlockGeo, pageBlockMats);
  leftBlockMesh.castShadow = true;
  leftBlockMesh.receiveShadow = true;
  leftStack.add(leftBlockMesh);

  // Front Cover Lid — rounded bevelled board hinged accurately at spine axis (`x = 0`)
  // Uses unified 2-material bevelled geometry: mat 0 = debossed leather + metallic gold foil
  // on the flat top cap, mat 1 = seamless binding leather across bevels, rounded corners & underside!
  const lidPivot = makeGroup(root, 0, PAGE_Y, 0);
  const frontCoverGeo = makeBevelledCoverGeometry(coverW, COVER_H, coverD, coverCornerR, coverBevel, true);
  const lidMesh = new THREE.Mesh(frontCoverGeo, [matCoverFront, matCoverLeather]);
  lidMesh.position.set(-0.02, 0, 0);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  // Cream linen endpaper on underside (-y) of front cover (visible as cover swings open!)
  const innerEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.02, D + 0.04), matEndpaper);
  innerEndpaper.rotation.x = Math.PI / 2;
  innerEndpaper.position.set(W / 2, -0.002, 0);
  innerEndpaper.receiveShadow = true;
  lidPivot.add(innerEndpaper);

  // Exact world-space focal anchor for shallow Depth of Field on the closed cover title
  const coverTitleFocus = new THREE.Vector3(coverW * 0.50, PAGE_Y + COVER_H, -0.06);

  // 4. Data-Driven Pop-Up Layer Factory
  function createLayer(data, parentNode, cutoutAssets, hitList) {
    const hingeGroup = makeGroup(parentNode, ...data.hinge);
    const bodyGroup = makeGroup(hingeGroup);
    const [w, h] = data.size;
    const type = data.type;
    const thickness = data.thickness || 0.026;

    // Optional child anchor node (for layers whose `parent` is this layer — e.g. mandap pillars on `base`)
    let childMount = bodyGroup;
    const dynamicParts = {
      struts: [],
      boxWalls: [],
      steps: [],
      contactShadow: null
    };

    if (type === 'card') {
      // Thin (~1 mm) precision die-cut photographic card scaled proportionally by `height` in config
      const cardT = Math.min(thickness, 0.011);
      const asset = cutoutAssets[data.id];
      const cw = asset.worldWidth || w;
      const ch = asset.worldHeight || h;

      const edgeGeo = buildCardEdgeGeometry(asset.alphaGrid, cw, ch, cardT);
      const edgeMesh = new THREE.Mesh(edgeGeo, matCream);
      edgeMesh.castShadow = true;
      edgeMesh.receiveShadow = true;
      bodyGroup.add(edgeMesh);

      const depthMat = new THREE.MeshDepthMaterial({
        map: asset.texture,
        alphaTest: 0.45,
        depthPacking: THREE.RGBADepthPacking
      });

      const frontMat = new THREE.MeshStandardMaterial({
        map: asset.texture,
        alphaTest: 0.45,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.12
      });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), frontMat);
      front.position.set(0, ch / 2, cardT / 2 + 0.0008);
      front.castShadow = true;
      front.receiveShadow = true;
      front.customDepthMaterial = depthMat;
      bodyGroup.add(front);

      const backMat = new THREE.MeshStandardMaterial({
        map: asset.texture,
        color: '#ede2cb',
        alphaTest: 0.45,
        roughness: 0.97,
        metalness: 0.0,
        envMapIntensity: 0.10
      });
      const back = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), backMat);
      back.rotation.y = Math.PI;
      back.position.set(0, ch / 2, -cardT / 2 - 0.0008);
      back.castShadow = true;
      back.receiveShadow = true;
      back.customDepthMaterial = depthMat;
      bodyGroup.add(back);

      // Thin (~1 mm) folded cardstock L-hinge base tab & slim rear paper easel prop
      makeBox(bodyGroup, Math.min(cw * 0.50, 0.58), 0.008, 0.11, 0, 0.004, 0.042, matCream, true, true);
      const easel = makeBox(bodyGroup, 0.042, Math.min(ch * 0.28, 0.30), 0.009, 0, Math.min(ch * 0.14, 0.15), -0.048, matIvory, true, true);
      easel.rotation.x = -0.30;

      // Soft contact shadow directly on the step/tier surface the cutout stands on
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, cw * 0.88, 0.28, 0, 0.004, 0.03, 0.44);

      if (data.interactive) {
        front.userData = {
          target: hingeGroup,
          shadow: dynamicParts.contactShadow,
          label: data.label,
          caption: data.caption || 'Cutout',
          url: asset.url,
          kind: 'cutout',
          baseY: data.hinge[1]
        };
        hitList.push(front);
      }
    } else if (type === 'platform') {
      // Low Tiered Folded-Card Steps (`fold: 'box'`, ~1 mm thin cardstock sheets)
      const boxH = data.height || 0.14;
      const deckGroup = makeGroup(hingeGroup, 0, 0, 0);
      childMount = deckGroup;

      // Thin (~1 mm) printed top cardstock sheet + subtle low second rear step card for the back row
      const deckMat = makePrintedMat(craftTex.stepCard, 0);
      const mainSheet = new THREE.Mesh(
        new THREE.BoxGeometry(w, CARD_THIN, h),
        [matCream, matCream, deckMat, matIvory, matCream, matCream]
      );
      mainSheet.position.set(0, CARD_THIN / 2, 0);
      mainSheet.castShadow = true;
      mainSheet.receiveShadow = true;
      deckGroup.add(mainSheet);

      // Subtle low rear riser card (gentle 2nd tier for back row standing figures, thin folded card)
      const tier2H = 0.055;
      const tier2D = h * 0.44;
      makeBox(deckGroup, w - 0.24, CARD_THIN, tier2D, 0, tier2H, -h * 0.26, matCream, true, true);
      makeBox(deckGroup, w - 0.24, tier2H, CARD_THIN, 0, tier2H / 2, -h * 0.26 + tier2D / 2, matIvory, true, true);

      // Thin (~1 mm) hinged collapsible cardstock riser walls around perimeter
      const frontWall = makeGroup(hingeGroup, 0, 0, h / 2 - 0.008);
      makeFlatPrintedCard(frontWall, w - 0.02, boxH, craftTex.stepCard, 0, boxH / 2, 0, false, CARD_THIN);

      const backWall = makeGroup(hingeGroup, 0, 0, -h / 2 + 0.008);
      makeBox(backWall, w - 0.02, boxH, CARD_THIN, 0, boxH / 2, 0, matIvory, true, true);

      const leftWall = makeGroup(hingeGroup, -w / 2 + 0.008, 0, 0);
      makeBox(leftWall, CARD_THIN, boxH, h - 0.02, 0, boxH / 2, 0, matIvory, true, true);

      const rightWall = makeGroup(hingeGroup, w / 2 - 0.008, 0, 0);
      makeBox(rightWall, CARD_THIN, boxH, h - 0.02, 0, boxH / 2, 0, matIvory, true, true);

      dynamicParts.boxWalls.push(frontWall, backWall, leftWall, rightWall);
      dynamicParts.deckGroup = deckGroup;
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, w + 0.42, h + 0.36, 0, 0.003, 0.03, 0.46);
    } else if (type === 'steps') {
      // Thin Folded Accordion Cardstock Staircase (3 low folded paper steps, ~1 mm card)
      const totalH = data.height || 0.14;
      const numSteps = 3;
      const stepW = w / numSteps;
      const dir = data.side === 'left' ? 1 : -1;
      const treadMat = makePrintedMat(craftTex.stepCard, 0);

      for (let i = 0; i < numSteps; i++) {
        const stepHeight = (totalH * (i + 1)) / numSteps;
        const sx = dir * (-w / 2 + (i + 0.5) * stepW);
        const stepGroup = makeGroup(bodyGroup, sx, 0, 0);

        // Thin (~1 mm) folded cardstock tread
        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(stepW + 0.01, CARD_THIN, h),
          [matCream, matCream, treadMat, matIvory, matCream, matCream]
        );
        tread.position.set(0, stepHeight, 0);
        tread.castShadow = true;
        tread.receiveShadow = true;
        stepGroup.add(tread);

        // Thin (~1 mm) folded paper riser & thin side stringer card
        makeBox(stepGroup, CARD_THIN, stepHeight, h - 0.01, -dir * (stepW / 2), stepHeight / 2, 0, matCream, true, true);
        makeBox(stepGroup, stepW + 0.01, stepHeight, CARD_THIN, 0, stepHeight / 2, h / 2 - 0.006, matIvory, true, true);
        makeBox(stepGroup, stepW + 0.01, stepHeight, CARD_THIN, 0, stepHeight / 2, -h / 2 + 0.006, matIvory, true, true);

        stepGroup.userData.stepLevel = (i + 1) / numSteps;
        dynamicParts.steps.push(stepGroup);
      }
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, w + 0.24, h + 0.22, 0, 0.003, 0.02, 0.36);
    } else if (type === 'railing') {
      // Die-Cut Printed Card Balustrade (~1 mm thin card folded directly from the page!)
      makeBox(bodyGroup, w, 0.007, 0.075, 0, 0.0035, 0.024, matIvory, false, true); // folded base tab
      makeFlatPrintedCard(bodyGroup, w, h, craftTex.railing, 0, h / 2, 0, true, CARD_THIN);
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, w + 0.14, 0.20, 0, 0.003, 0.02, 0.32);
    } else if (type === 'pillar') {
      // Flat Printed Card Pillar joined as a simple 90° L/box fold (~1 mm cardstock, NOT solid box/cylinder!)
      const faceW = w;
      const sideDir = data.side === 'left' ? -1 : 1;
      // Front printed card face
      makeFlatPrintedCard(bodyGroup, faceW, h, craftTex.pillar, 0, h / 2, 0, false, CARD_THIN);
      // Folded 90° side card flap joined seamlessly along the outer crease edge (classic box-fold paper pillar!)
      const sideFlap = makeFlatPrintedCard(
        bodyGroup,
        faceW * 0.82,
        h,
        craftTex.pillar,
        sideDir * (faceW / 2 - CARD_THIN * 0.5),
        h / 2,
        -faceW * 0.41,
        false,
        CARD_THIN
      );
      sideFlap.rotation.y = Math.PI / 2;
      // Glued paper fold tab at the bottom crease
      makeBox(bodyGroup, faceW * 1.15, 0.007, 0.09, 0, 0.0035, 0.032, matCream, false, true);
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, faceW * 1.8, 0.24, 0, 0.003, 0.02, 0.34);
    } else if (type === 'canopy') {
      // Lighter Airy Mandap Canopy: Thin (~1 mm) Printed Card Roof Sheet + Die-Cut Scalloped Valance & Marigold Strips
      const roofMat = makePrintedMat(craftTex.canopyRoof, 0);
      const roofSheet = new THREE.Mesh(
        new THREE.BoxGeometry(w, CARD_THIN, h),
        [matCream, matCream, roofMat, matIvory, matCream, matCream]
      );
      roofSheet.position.set(0, 0, 0);
      roofSheet.castShadow = true;
      roofSheet.receiveShadow = true;
      bodyGroup.add(roofSheet);

      // Thin (~1 mm) die-cut printed scalloped valance + printed marigold swags hanging down along the front crease
      const frontDropH = 0.66;
      makeFlatPrintedCard(
        bodyGroup,
        w + 0.06,
        frontDropH,
        craftTex.canopyValance,
        0,
        -frontDropH / 2 + 0.01,
        h / 2,
        true,
        CARD_THIN
      );

      // Thin (~1 mm) die-cut printed side scalloped valance cards on left & right flanks
      const sideDropH = 0.34;
      for (const sx of [-w / 2, w / 2]) {
        const sideVal = makeFlatPrintedCard(
          bodyGroup,
          h,
          sideDropH,
          craftTex.canopyValance,
          sx,
          -sideDropH / 2 + 0.01,
          0,
          true,
          CARD_THIN
        );
        sideVal.rotation.y = Math.PI / 2;
      }

      // Slim folded paper corner hinge gussets connecting the thin canopy panel to the 4 folded pillars
      for (const sx of [-w * 0.44, w * 0.44]) {
        for (const sz of [-h * 0.42, h * 0.42]) {
          const tab = makeBox(bodyGroup, 0.12, 0.14, CARD_THIN, sx, -0.07, sz, matCream, false, true);
          tab.rotation.z = sx < 0 ? 0.24 : -0.24;
        }
      }
    } else if (type === 'garland') {
      // Narrow Die-Cut Printed Marigold Card Strip (~1 mm card with die-cut scalloped flower edges, NO 3D spheres!)
      makeBox(bodyGroup, w, 0.007, 0.075, 0, 0.0035, 0.022, matIvory, false, true);
      makeFlatPrintedCard(bodyGroup, w, h * 1.45, craftTex.garlandStrip, 0, (h * 1.45) / 2, 0, true, CARD_THIN);
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, w + 0.16, 0.22, 0, 0.003, 0.02, 0.34);
    } else if (type === 'flowerUrn') {
      // Thin (~1 mm) Die-Cut Printed Paper Flower Urn / Kalash Card (folded from the page)
      makeBox(bodyGroup, w * 0.65, 0.007, 0.075, 0, 0.0035, 0.022, matCream, false, true);
      makeFlatPrintedCard(bodyGroup, w, h, craftTex.flowerUrn, 0, h / 2, 0, true, CARD_THIN);
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, w + 0.16, 0.22, 0, 0.003, 0.02, 0.32);
    } else if (type === 'foliage') {
      // Minimal folded-paper botanical cluster for the Pre-Wedding test spread
      makeBox(bodyGroup, w * 0.55, 0.014, 0.10, 0, 0.007, 0.02, matIvory, false, true);
      const fronds = [
        [-0.20, h * 0.42, 0.32, 0.24, h * 0.68, matLeaf],
        [0.0, h * 0.50, 0.0, 0.28, h * 0.88, makeCardMat('#687d4b')],
        [0.20, h * 0.40, -0.34, 0.22, h * 0.64, matLeaf]
      ];
      for (const [fx, fy, rz, fw, fh, fm] of fronds) {
        const frond = makeBox(bodyGroup, fw, fh, 0.022, fx, fy, 0, fm, true, true);
        frond.rotation.z = rz;
      }
      dynamicParts.contactShadow = makeShadowPlane(hingeGroup, w + 0.16, 0.26, 0, 0.004, 0.02, 0.24);
    } else if (type === 'swing') {
      // Minimal paper garden swing with A-frame uprights, hanging cords, and seat
      for (const sx of [-w / 2, w / 2]) {
        makeBox(bodyGroup, 0.068, h, 0.044, sx, h / 2, 0, matWoodTrim, true, true);
        makeBox(bodyGroup, 0.16, 0.016, 0.12, sx, 0.008, 0.02, matIvory, false, true);
      }
      makeBox(bodyGroup, w + 0.18, 0.08, 0.052, 0, h - 0.04, 0, matWoodTrim, true, true);
      for (const rx of [-0.46, 0.46]) {
        makeBox(bodyGroup, 0.020, h * 0.68, 0.020, rx, h * 0.62, 0.02, matBrass, true, true);
      }
      makeBox(bodyGroup, 1.08, 0.055, 0.28, 0, h * 0.28, 0.06, matCream, true, true);
    } else if (type === 'lights') {
      // Connected catenary string-light arch for the Pre-Wedding test spread
      for (const sx of [-w / 2, w / 2]) {
        makeBox(bodyGroup, 0.044, h, 0.036, sx, h / 2, 0, matLeaf, true, true);
        makeBox(bodyGroup, 0.14, 0.014, 0.10, sx, 0.007, 0.02, matIvory, false, true);
      }
      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#f5d999',
        emissive: '#b86c22',
        emissiveIntensity: 0.72,
        roughness: 0.65
      });
      const bulbGeo = new THREE.SphereGeometry(0.036, 10, 8);
      const pts = [];
      const count = 15;
      for (let i = 0; i <= count; i++) {
        const u = i / count;
        const bx = -w / 2 + u * w;
        const by = h - 0.05 - 0.30 * Math.sin(u * Math.PI);
        pts.push(new THREE.Vector3(bx, by, 0));
        if (i > 0 && i < count) {
          const b = new THREE.Mesh(bulbGeo, bulbMat);
          b.position.set(bx, by - 0.032, 0);
          bodyGroup.add(b);
        }
      }
      const wireCurve = new THREE.CatmullRomCurve3(pts);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 24, 0.009, 6, false), matWoodTrim);
      bodyGroup.add(wire);
    }

    // Update fold kinematics cleanly for any progress `v ∈ [0, 1]`
    function update(v) {
      const t = layerProgress(v, data.startDelay, data.duration);
      const hoverVal = hingeGroup.userData.hover || 0;

      if (data.fold === 'box') {
        // Collapsible 4-wall box fold: shears completely flat at t = 0, squares up to 90° at t = 1
        const boxH = data.height || 0.22;
        const { foldAngle, topY, topShiftZ } = boxFoldKinematics(t, boxH);
        if (dynamicParts.deckGroup) {
          dynamicParts.deckGroup.position.set(0, topY, (1 - t) * boxH * 0.45);
        }
        for (const wall of dynamicParts.boxWalls) {
          wall.rotation.x = foldAngle;
        }
      } else if (data.fold === 'parallel') {
        // Four-bar parallelogram rise for staircases / raised decks
        const fullH = data.height || 0.22;
        const { liftY, shiftZ } = parallelLinkage(t, fullH);
        if (type === 'steps') {
          hingeGroup.rotation.x = 0;
          bodyGroup.position.set(0, 0, shiftZ * 0.25);
          // Scale riser heights smoothly from flat paper onto page
          bodyGroup.scale.y = Math.max(0.015, Math.sin((Math.PI / 2) * t));
        } else {
          bodyGroup.position.set(0, liftY, shiftZ);
        }
      } else if (data.fold === 'floating') {
        // Canopy rides seamlessly atop the 4 rising mandap pillars (`y = H * sin(PI/2 * t)`),
        // preventing pillars from ever piercing through the roof during unfolding!
        const liftTarget = (data.height || 1.87) - data.hinge[1];
        const theta = (Math.PI / 2) * t;
        bodyGroup.position.set(0, liftTarget * Math.sin(theta) + 0.03 * (1 - t), Math.cos(theta) * 0.32);
        bodyGroup.rotation.x = -0.06 * (1 - t);
      } else if (data.fold === 'v-fold') {
        // Coupled crease fold + lateral fan about V-fold angle
        hingeGroup.rotation.x = (Math.PI / 2) * (1 - t);
        const targetYaw = data.vAngle ?? (data.hinge[0] < 0 ? 0.20 : -0.20);
        hingeGroup.rotation.y = targetYaw * t;
        bodyGroup.position.set(0, 0, 0);
      } else {
        // Standard paper crease hinge fold around X or Y axis
        const restAngle = data.finalAngle || 0;
        if (data.hingeAxis === 'y') {
          hingeGroup.rotation.y = (Math.PI / 2) * (1 - t) + restAngle * t;
        } else {
          hingeGroup.rotation.x = (Math.PI / 2) * (1 - t) + restAngle * t;
        }
        bodyGroup.position.set(0, 0, 0);
      }

      // Restrained hover lift for interactive cutouts + responsive contact shadow expansion
      hingeGroup.position.y = data.hinge[1] + hoverVal * 0.085 * t;
      if (dynamicParts.contactShadow) {
        dynamicParts.contactShadow.material.opacity = (0.34 + hoverVal * 0.16) * t;
        const s = 1 + hoverVal * 0.12;
        dynamicParts.contactShadow.scale.set(s, s, 1);
      }

      // Clean visibility cut-off when completely folded flat so outgoing/incoming never clash
      hingeGroup.visible = v > 0.008 && t > 0.008;
    }

    return { data, hingeGroup, childMount, update };
  }

  // 5. Build All Configured Spreads (Chapters 01–05, pre-fetching all spread assets in parallel)
  const spreads = [];
  const hits = [];
  const cutoutMemo = new Map();

  const spreadAssetsList = await Promise.all(
    SPREADS.map(async (spreadCfg) => {
      const photoObjs = await Promise.all(
        spreadCfg.photos.map((p) => photoAsset(p.asset, p.label, spreadCfg.color, renderer))
      );
      const cutoutAssets = {};
      await Promise.all(
        spreadCfg.layers
          .filter((l) => l.type === 'card')
          .map(async (l) => {
            const targetH = l.height || l.size[1];
            const memoKey = `${l.asset}|${targetH}|${l.maxWidth || ''}|${liteMode}`;
            if (!cutoutMemo.has(memoKey)) {
              cutoutMemo.set(
                memoKey,
                cutAsset(
                  l.asset,
                  l.label,
                  l.color,
                  l.size[0] / l.size[1],
                  renderer,
                  l.figureCount || 1,
                  l.posture || 'standing',
                  targetH,
                  l.maxWidth || null,
                  liteMode
                )
              );
            }
            cutoutAssets[l.id] = await cutoutMemo.get(memoKey);
          })
      );
      return { photoObjs, cutoutAssets };
    })
  );

  for (let sIdx = 0; sIdx < SPREADS.length; sIdx++) {
    const spreadCfg = SPREADS[sIdx];
    const { photoObjs, cutoutAssets } = spreadAssetsList[sIdx];
    const container = makeGroup(root, 0, PAGE_Y, 0);

    // Curved bound left & right active pages
    const artL = pageArtwork(procPaper.canvas, spreadCfg, 'left', renderer);
    const artR = pageArtwork(procPaper.canvas, spreadCfg, 'right', renderer);
    const matL = makePageMat(artL.texture);
    const matR = makePageMat(artR.texture);

    const pageLGeo = makeCurvedPageGeometry(W, T, D, 'left', mobile ? 14 : 24);
    const pageRGeo = makeCurvedPageGeometry(W, T, D, 'right', mobile ? 14 : 24);

    // Spine-hinged left wing so the first spread's left page & photo swing down smoothly with the front cover!
    const leftWing = makeGroup(container, 0, 0, 0);

    const pageL = new THREE.Mesh(pageLGeo, [matEdgeMid, matEdgeMid, matL, matIvory, matEdgeMid, matEdgeMid]);
    pageL.receiveShadow = true;
    leftWing.add(pageL);

    const pageR = new THREE.Mesh(pageRGeo, [matEdgeMid, matEdgeMid, matR, matIvory, matEdgeMid, matEdgeMid]);
    pageR.receiveShadow = true;
    container.add(pageR);

    // Mounted archival flat printed photographs on left & right pages
    const photoHolders = [];
    for (let i = 0; i < spreadCfg.photos.length; i++) {
      const p = spreadCfg.photos[i];
      const a = photoObjs[i];
      const surfY = gutterDip(Math.abs(p.position[0]), W);
      const mountParent = p.position[0] < 0 ? leftWing : container;
      const holder = makeGroup(mountParent, p.position[0], p.position[1] + surfY, p.position[2]);
      holder.rotation.y = p.rotation;

      // Soft contact shadow directly under the mounted print
      const pShadow = makeShadowPlane(holder, p.size[0] + 0.24, p.size[1] + 0.24, 0.02, -0.008, 0.03, 0.40);

      // Thick cream passe-partout card mount
      makeBox(holder, p.size[0] + 0.11, 0.022, p.size[1] + 0.11, 0, 0, 0, matCream, true, true);

      // Matte printed photograph surface
      const pMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshStandardMaterial({ map: a.texture, roughness: 0.90, metalness: 0.0 })
      );
      pMesh.rotation.x = -Math.PI / 2;
      pMesh.position.y = 0.013;
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      holder.add(pMesh);

      // Subtle paper photo-corner mounting tabs at the 4 corners
      const cx = p.size[0] / 2 + 0.02;
      const cz = p.size[1] / 2 + 0.02;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const tab = makeBox(holder, 0.09, 0.008, 0.09, sx * cx, 0.015, sz * cz, matWoodTrim, false, true);
        tab.rotation.y = Math.PI / 4;
      }

      pMesh.userData = {
        target: holder,
        shadow: pShadow,
        photoBase: holder.position.y,
        label: p.label,
        caption: p.caption,
        url: a.url,
        kind: 'photo'
      };
      hits.push(pMesh);
      photoHolders.push(holder);
    }

    // Build all data-driven pop-up layers, respecting `parent` hierarchy
    const layers = [];
    const mounts = {};
    for (const layerCfg of spreadCfg.layers) {
      const parentNode = layerCfg.parent && mounts[layerCfg.parent] ? mounts[layerCfg.parent] : container;
      const built = createLayer(layerCfg, parentNode, cutoutAssets, hits);
      mounts[layerCfg.id] = built.childMount;
      layers.push(built);
    }

    // Pre-composite curling page textures (front +y face AND 180°-aligned reverse -y face)
    const printedFrontR = makePageMat(
      printedPage(artR.canvas, photoObjs[1], spreadCfg.photos[1], W, D, renderer, 'right', false)
    );
    const printedBackL = makePageMat(
      printedPage(artL.canvas, photoObjs[0], spreadCfg.photos[0], W, D, renderer, 'left', true)
    );

    spreads.push({
      config: spreadCfg,
      container,
      leftWing,
      pageL,
      pageR,
      photos: photoHolders,
      layers,
      printedFrontR,
      printedBackL
    });
    container.visible = false;
  }

  // 6. Realistic Segmented Curling Page Mesh (lighter segmentation in mobile/lite mode)
  const segX = liteMode ? 18 : mobile ? S.mobileSegments : S.pageSegments;
  const segZ = liteMode ? 3 : mobile ? S.mobileDepthSegments : S.pageDepthSegments;
  const curlGeo = new THREE.BoxGeometry(W, T, D, segX, 1, segZ);
  curlGeo.translate(W / 2, 0, 0);
  const restPositions = Float32Array.from(curlGeo.attributes.position.array);

  const curlMesh = new THREE.Mesh(curlGeo, [
    matEdgeMid,
    matEdgeMid,
    spreads[0].printedFrontR,
    spreads[1].printedBackL,
    matEdgeMid,
    matEdgeMid
  ]);
  // Elevated slightly above stationary page surface so curling leaf never z-fights or clips
  curlMesh.position.y = PAGE_Y + T * 0.65;
  curlMesh.castShadow = true;
  curlMesh.receiveShadow = true;
  curlMesh.frustumCulled = false;
  root.add(curlMesh);
  curlMesh.visible = false;

  /**
   * Deforms the segmented curling leaf using constant-arc-length paper kinematics.
   * Supports subtle diagonal corner lift when `cornerBias > 0` (e.g., manual drag from lower corner).
   */
  function bend(t, reverse = false, cornerBias = 0) {
    const pos = curlGeo.attributes.position;
    const baseT = reverse ? 1 - t : t;
    // Slight smooth easing on diagonal twist: strongest near start/middle of drag, flattens cleanly at 0 & 1
    const twistEnv = Math.sin(Math.PI * baseT) * clamp(cornerBias, 0, 1);

    for (let i = 0; i < pos.count; i++) {
      const rx = restPositions[i * 3];
      const ry = restPositions[i * 3 + 1];
      const rz = restPositions[i * 3 + 2];

      // Normalized Z from top/back (0) to bottom/front corner (1)
      const zv = clamp((rz + D / 2) / D);
      // Lower corner leads slightly ahead in turn progress during corner drag
      const localT = clamp(baseT + (zv - 0.5) * 0.10 * twistEnv);
      const localTwist = twistEnv * zv * 0.35;

      const [px, py] = curlPoint(rx / W, W, localT, ry, localTwist);
      pos.setXYZ(i, px, py, rz);
    }
    pos.needsUpdate = true;
    curlGeo.computeVertexNormals();
  }

  function fold(spreadIndex, progress) {
    for (const l of spreads[spreadIndex].layers) {
      l.update(progress);
    }
  }

  /**
   * Album opening state `v ∈ [0, 1]`.
   *
   * Physical choreography:
   * - `0.00 -> 0.90`: Front cover rotates smoothly around its real spine hinge (`0 -> PI`),
   *   dropping its hinge Y from `PAGE_Y` down to `COVER_H` so it lands flush on the table as
   *   the left cover with zero detachment from the spine.
   * - `0.48 -> 0.88`: Left page stack fans cleanly into place behind the cover once cover clears ~85°.
   * - `0.54 -> 1.00`: Wedding pop-up spread unfolds mechanically after the cover clears the stage
   *   (zero clipping through the rotating cover!).
   */
  function resetLeftWing(spread) {
    if (!spread?.leftWing) return;
    spread.leftWing.position.set(0, 0, 0);
    spread.leftWing.rotation.set(0, 0, 0);
  }

  function opening(v) {
    // Quintic C2-continuous S-curve cover opening (zero acceleration jerk at start or settle)
    const coverT = smoother(clamp(v / 0.84));
    const coverAngle = Math.PI * coverT;

    // Rotate front cover smoothly about the real spine hinge
    lidPivot.visible = true;
    lidPivot.rotation.z = coverAngle;
    // Smoothly lower hinge Y as cover rotates from top of right stack down to table surface
    const settleFrac = smoother(clamp((coverT - 0.36) / 0.64));
    lidPivot.position.y = PAGE_Y * (1 - settleFrac) + COVER_H * settleFrac;

    // Smoothly flatten the rounded closed spine into the open spine cradle without a hard pop
    const spineFlatten = smooth(clamp((coverT - 0.24) / 0.30));
    spineGroup.visible = spineFlatten < 0.99;
    spineGroup.scale.set(Math.max(0.04, 1 - spineFlatten * 0.92), 1, 1);
    openSpine.visible = coverT >= 0.36;
    gutterStrip.visible = coverT > 0.48;

    // Cross-fade tabletop ambient contact shadow from closed footprint to open spread footprint
    closedTableShadow.visible = coverT < 0.72;
    closedTableShadow.material.opacity = 0.72 * (1 - smooth(clamp((coverT - 0.22) / 0.50)));
    openTableShadow.visible = coverT > 0.20;
    openTableShadow.material.opacity = 0.60 * smooth(clamp((coverT - 0.20) / 0.60));

    // Spread 0 right page & photo sit naturally underneath the closed lid from the very beginning (zero pop!),
    // while the left page block + left page + left photo swing smoothly down onto the table WITH the cover
    // once the cover passes vertical (~88°, edge-on to camera)!
    spreads.forEach((s) => {
      s.container.visible = false;
      resetLeftWing(s);
    });

    const first = spreads[0];
    const coverLifted = coverT > 0.008;
    first.container.visible = coverLifted;
    first.pageR.visible = coverLifted;
    first.photos[1].visible = coverLifted;
    rightStack.visible = true;

    const pastVertical = coverT >= 0.485;
    leftStack.visible = pastVertical;
    leftStack.scale.set(1, 1, 1);
    first.pageL.visible = pastVertical;
    first.photos[0].visible = pastVertical;

    if (pastVertical) {
      // Rigidly swing leftStack + first.leftWing down from vertical (-90°) to flat (0°) around (0, COVER_H, 0)
      const thetaLeft = Math.min(0, coverAngle - Math.PI);
      leftStack.rotation.z = thetaLeft;
      first.leftWing.rotation.z = thetaLeft;
      first.leftWing.position.x = -STACK_H * Math.sin(thetaLeft);
      first.leftWing.position.y = -STACK_H * (1 - Math.cos(thetaLeft));
    } else {
      leftStack.rotation.z = 0;
    }

    // Unfold wedding pop-up smoothly once cover clears ~96° so nothing ever clips the swinging cover
    const popupProgress = mechanicalEaseOut(clamp((v - 0.46) / 0.54));
    fold(0, popupProgress);
    curlMesh.visible = false;
  }

  /**
   * Sets a spread into its fully open, settled overview state.
   */
  function overview(activeIndex) {
    lidPivot.visible = true;
    lidPivot.rotation.z = Math.PI;
    lidPivot.position.y = COVER_H;
    spineGroup.visible = false;
    spineGroup.scale.set(1, 1, 1);
    openSpine.visible = true;
    gutterStrip.visible = true;
    closedTableShadow.visible = false;
    openTableShadow.visible = true;
    openTableShadow.material.opacity = 0.60;

    leftStack.visible = true;
    leftStack.scale.set(1, 1, 1);
    leftStack.rotation.z = 0;
    rightStack.visible = true;

    spreads.forEach((s, i) => {
      resetLeftWing(s);
      const isCurrent = i === activeIndex;
      s.container.visible = isCurrent;
      s.pageL.visible = isCurrent;
      s.pageR.visible = isCurrent;
      s.photos.forEach((p) => { p.visible = isCurrent; });
      fold(i, isCurrent ? 1 : 0);
    });
    curlMesh.visible = false;
  }

  /**
   * Synchronized spread-to-spread page-turn transition.
   * Outgoing spread folds down rapidly before the curling leaf crosses its footprint;
   * incoming spread rises smoothly behind the clearing leaf.
   * Pass `forceDir = 1` (forward) or `-1` (reverse) when wrapping cleanly across loop boundaries.
   */
  function transition(fromIdx, toIdx, seconds, cornerBias = 0, forceDir = 0) {
    const state = turnAt(seconds, S.curlDuration, S.unfoldDuration, S.outgoingFoldDuration);
    const rev = forceDir !== 0 ? forceDir < 0 : toIdx < fromIdx;
    const fromSpread = spreads[fromIdx];
    const toSpread = spreads[toIdx];

    spreads.forEach((s) => { s.container.visible = false; });
    fromSpread.container.visible = true;
    toSpread.container.visible = true;

    const curlDone = state.page >= 0.999;

    // Stationary page visibility: only one sheet visible per side at any instant (zero z-fighting)
    if (!rev) {
      fromSpread.pageL.visible = !curlDone;
      fromSpread.pageR.visible = false;
      toSpread.pageL.visible = curlDone;
      toSpread.pageR.visible = true;
    } else {
      fromSpread.pageL.visible = false;
      fromSpread.pageR.visible = !curlDone;
      toSpread.pageL.visible = true;
      toSpread.pageR.visible = curlDone;
    }

    fromSpread.photos[0].visible = fromSpread.pageL.visible;
    fromSpread.photos[1].visible = fromSpread.pageR.visible;
    toSpread.photos[0].visible = toSpread.pageL.visible;
    toSpread.photos[1].visible = toSpread.pageR.visible;

    // Collapse outgoing pop-up cleanly ahead of the sweeping page so right pillars/stairs
    // fold flat before the curling leaf reaches 22–25% (zero page-to-mandap collision!)
    const safeOut = clamp(1 - smooth(state.page / 0.24));
    fold(fromIdx, Math.min(state.outgoing, safeOut));
    fold(toIdx, state.incoming);

    curlMesh.visible = !curlDone;
    if (!curlDone) {
      curlMesh.material = [
        matEdgeMid,
        matEdgeMid,
        rev ? toSpread.printedFrontR : fromSpread.printedFrontR,
        rev ? fromSpread.printedBackL : toSpread.printedBackL,
        matEdgeMid,
        matEdgeMid
      ];
      bend(state.page, rev, cornerBias);
    }

    if (state.incoming >= 1) {
      overview(toIdx);
    }
  }

  /**
   * Subtle tactile corner peek when hovering near the lower-right or lower-left page corner.
   * Gently lifts just the active page corner without collapsing the pop-up scene.
   */
  function cornerPeek(activeIdx, side, amount) {
    const a = clamp(amount);
    if (a <= 0.002) {
      curlMesh.visible = false;
      spreads[activeIdx].pageL.visible = true;
      spreads[activeIdx].pageR.visible = true;
      spreads[activeIdx].photos.forEach((p) => { p.visible = true; });
      return;
    }
    const isRight = side === 'right';
    const nextIdx = isRight ? (activeIdx + 1) % spreads.length : activeIdx - 1;
    if (nextIdx < 0 || nextIdx >= spreads.length) return;

    const cur = spreads[activeIdx];
    const nxt = spreads[nextIdx];
    curlMesh.visible = true;
    curlMesh.material = [
      matEdgeMid,
      matEdgeMid,
      isRight ? cur.printedFrontR : nxt.printedFrontR,
      isRight ? nxt.printedBackL : cur.printedBackL,
      matEdgeMid,
      matEdgeMid
    ];
    // Gently lift only the corner (~4.5% arc) with strong diagonal bias
    bend(a * 0.055, !isRight, 1.0);
  }

  // Dispose helper for clean resource teardown if needed
  function dispose() {
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
  }

  /**
   * Pre-uploads all textures to VRAM and pre-compiles all PBR + shadow + alpha-cutout shader
   * variants while the hero poster is still visible, eliminating any frame drop during opening/turning.
   */
  function warmup(camera) {
    try {
      const seenTex = new Set();
      scene.traverse((obj) => {
        if (!obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap']) {
            const tex = m[key];
            if (tex && !seenTex.has(tex)) {
              seenTex.add(tex);
              renderer.initTexture?.(tex);
            }
          }
        }
      });

      openSpine.visible = true;
      gutterStrip.visible = true;
      openTableShadow.visible = true;
      leftStack.visible = true;
      curlMesh.visible = true;
      curlMesh.material = [
        matEdgeMid,
        matEdgeMid,
        spreads[0].printedFrontR,
        spreads[0].printedBackL,
        matEdgeMid,
        matEdgeMid
      ];
      spreads.forEach((s, idx) => {
        s.container.visible = true;
        s.pageL.visible = true;
        s.pageR.visible = true;
        s.photos.forEach((p) => { p.visible = true; });
        fold(idx, 1);
      });

      // Render one hidden pre-warm pass (while #heroPoster still covers the stage) so ALL
      // customDepthMaterial shadow-map shaders & pop-up cutout shaders compile upfront (zero mid-open hitch!)
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
    } catch {}
    opening(0);
  }

  // Initialize in closed album state
  opening(0);

  return {
    root,
    spreads,
    hits,
    coverTitleFocus,
    opening,
    overview,
    transition,
    fold,
    cornerPeek,
    warmup,
    dispose
  };
}

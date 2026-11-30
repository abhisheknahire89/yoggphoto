/**
 * Procedural PBR texture generation, optional asset loading,
 * warm interior PMREM environment lighting, and alpha-silhouette extraction
 * for precision die-cut photographic cards.
 */

import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { ASSETS } from './config.js';

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeTexture(canvas, renderer, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createRng(seed = 17) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates warm handmade archival paper albedo, subtle tangent-space normal map,
 * and matte roughness map. Designed to remain refined and clean at close-up distances.
 */
export function paper(renderer) {
  const size = 1024;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const r = createRng(42);

  // Warm matte cream cotton paper base
  g.fillStyle = '#f2e8d4';
  g.fillRect(0, 0, size, size);

  // Ultra-subtle low-frequency warm tonal softness
  for (let i = 0; i < 32; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = 140 + r() * 220;
    const warm = r() > 0.45;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, warm ? 'rgba(224, 206, 176, 0.06)' : 'rgba(255, 250, 240, 0.07)');
    grad.addColorStop(1, 'rgba(242, 232, 212, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }

  // Crisp, fine paper tooth grain (stays tactile & matte at close range, never noisy)
  const img = g.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const delta = (r() - 0.5) * 7.2;
    data[i] = Math.min(255, Math.max(0, data[i] + delta));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + delta * 0.97));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + delta * 0.92));
  }
  g.putImageData(img, 0, 0);

  // Fine cotton rag fibers
  for (let i = 0; i < 3200; i++) {
    const x = r() * size;
    const y = r() * size;
    const len = 3 + r() * 9;
    const ang = r() * Math.PI * 2;
    g.strokeStyle = r() > 0.3
      ? `rgba(148, 122, 88, ${r() * 0.055})`
      : `rgba(255, 250, 240, ${r() * 0.08})`;
    g.lineWidth = 0.6 + r() * 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }

  // Subtle heightfield-derived tangent-space normal map (512x512)
  const nSize = 512;
  const hBuf = new Float32Array(nSize * nSize);
  for (let i = 0; i < hBuf.length; i++) {
    hBuf[i] = r();
  }
  // Light 3x3 box blur on heightfield for soft organic paper tooth
  const smoothH = new Float32Array(nSize * nSize);
  for (let y = 0; y < nSize; y++) {
    for (let x = 0; x < nSize; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = (y + dy + nSize) % nSize;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = (x + dx + nSize) % nSize;
          sum += hBuf[yy * nSize + xx];
        }
      }
      smoothH[y * nSize + x] = sum / 9;
    }
  }
  const nc = makeCanvas(nSize);
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(nSize, nSize);
  const strength = 0.75;
  for (let y = 0; y < nSize; y++) {
    for (let x = 0; x < nSize; x++) {
      const l = smoothH[y * nSize + ((x - 1 + nSize) % nSize)];
      const ri = smoothH[y * nSize + ((x + 1) % nSize)];
      const u = smoothH[((y - 1 + nSize) % nSize) * nSize + x];
      const d = smoothH[((y + 1) % nSize) * nSize + x];
      const dx = (l - ri) * strength;
      const dy = (u - d) * strength;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * nSize + x) * 4;
      nImg.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  ng.putImageData(nImg, 0, 0);

  const colorTex = makeTexture(c, renderer, true);
  const normalTex = makeTexture(nc, renderer, false);
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;
  normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;

  return { color: colorTex, normal: normalTex, canvas: c };
}

/**
 * Generates dark Indian teak / walnut wooden tabletop textures:
 * albedo, tangent-space wood grain normal map, and satin-matte roughness map.
 */
export function wood(renderer) {
  const size = 1024;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const rc = makeCanvas(size);
  const rg = rc.getContext('2d');
  const r = createRng(91);

  // Warm dark walnut base
  g.fillStyle = '#382417';
  g.fillRect(0, 0, size, size);

  // Roughness base (satin matte oiled wood ~0.72)
  rg.fillStyle = 'rgb(186, 186, 186)';
  rg.fillRect(0, 0, size, size);

  // 4 wide natural wood planks with slight tone shifts and organic walnut variation
  const planks = 4;
  const plankH = size / planks;
  const tones = ['#3d2719', '#352115', '#422b1c', '#372316'];

  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    g.fillStyle = tones[p];
    g.fillRect(0, y0, size, plankH);

    // Broad warm organic burl/sapwood color clouds along each plank (breaks horizontal uniformity)
    for (let cIdx = 0; cIdx < 6; cIdx++) {
      const cx = r() * size;
      const cy = y0 + (0.2 + r() * 0.6) * plankH;
      const rad = 120 + r() * 220;
      const cGrad = g.createRadialGradient(cx, cy, 10, cx, cy, rad);
      cGrad.addColorStop(0, r() > 0.45 ? 'rgba(128, 82, 46, 0.14)' : 'rgba(20, 11, 6, 0.16)');
      cGrad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = cGrad;
      g.fillRect(0, y0, size, plankH);
    }

    // Warm longitudinal tonal bands inside each plank
    for (let b = 0; b < 18; b++) {
      const by = y0 + r() * plankH;
      const bh = 10 + r() * 36;
      const grad = g.createLinearGradient(0, by - bh, 0, by + bh);
      const lighter = r() > 0.48;
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, lighter ? 'rgba(116, 76, 44, 0.12)' : 'rgba(18, 10, 6, 0.13)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, y0, size, plankH);
    }

    // Organic flowing grain lines + cathedral arches
    const knotX = r() * size;
    const knotY = y0 + (0.25 + r() * 0.5) * plankH;
    for (let i = 0; i < 360; i++) {
      const gy = y0 + r() * plankH;
      const isWarm = r() > 0.56;
      const alpha = 0.035 + r() * 0.10;
      g.strokeStyle = isWarm
        ? `rgba(142, 95, 56, ${alpha})`
        : `rgba(18, 10, 5, ${alpha * 1.1})`;
      g.lineWidth = 0.6 + r() * 1.6;

      // Subtle roughness streak along grain (satin oiled walnut sheen)
      rg.strokeStyle = isWarm
        ? `rgba(146, 146, 146, ${alpha * 0.95})`
        : `rgba(216, 216, 216, ${alpha * 0.95})`;
      rg.lineWidth = g.lineWidth;

      const wave1 = (r() - 0.5) * 18;
      const wave2 = (r() - 0.5) * 18;
      const pull = Math.exp(-Math.abs(gy - knotY) / 56) * (gy > knotY ? 16 : -16);

      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(
        size * 0.3, gy + wave1,
        knotX, gy + pull,
        size, gy + wave2 * 0.25
      );
      g.stroke();

      rg.beginPath();
      rg.moveTo(0, gy);
      rg.bezierCurveTo(
        size * 0.3, gy + wave1,
        knotX, gy + pull,
        size, gy + wave2 * 0.25
      );
      rg.stroke();
    }

    // Subtle dark bevel seam between planks
    if (p > 0) {
      g.fillStyle = 'rgba(14, 8, 4, 0.58)';
      g.fillRect(0, y0 - 1, size, 2);
      g.fillStyle = 'rgba(116, 80, 48, 0.12)';
      g.fillRect(0, y0 + 1.5, size, 1.5);
      rg.fillStyle = 'rgb(240, 240, 240)';
      rg.fillRect(0, y0 - 1.5, size, 3);
    }
  }

  // Fine horizontal wood pores
  for (let i = 0; i < 4500; i++) {
    const px = r() * size;
    const py = r() * size;
    const len = 4 + r() * 14;
    g.fillStyle = `rgba(14, 8, 4, ${0.06 + r() * 0.12})`;
    g.fillRect(px, py, len, 1);
  }

  // Derive subtle wood normal map from luminance of albedo
  const nSize = 512;
  const small = makeCanvas(nSize);
  const sg = small.getContext('2d');
  sg.drawImage(c, 0, 0, nSize, nSize);
  const sData = sg.getImageData(0, 0, nSize, nSize).data;
  const nc = makeCanvas(nSize);
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(nSize, nSize);

  const lum = (x, y) => {
    const idx = (((y + nSize) % nSize) * nSize + ((x + nSize) % nSize)) * 4;
    return (sData[idx] * 0.3 + sData[idx + 1] * 0.59 + sData[idx + 2] * 0.11) / 255;
  };
  for (let y = 0; y < nSize; y++) {
    for (let x = 0; x < nSize; x++) {
      const dx = (lum(x - 1, y) - lum(x + 1, y)) * 1.4;
      const dy = (lum(x, y - 1) - lum(x, y + 1)) * 2.1;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * nSize + x) * 4;
      nImg.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  ng.putImageData(nImg, 0, 0);

  const map = makeTexture(c, renderer, true);
  const normalMap = makeTexture(nc, renderer, false);
  const roughnessMap = makeTexture(rc, renderer, false);
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.2, 2.4);
  }
  return { map, normalMap, roughnessMap };
}

/**
 * Generates woven raw-silk / linen bookcloth textures and the embossed front cover art
 * for Yog Photography — The Book of Life.
 */
export function coverCloth(renderer) {
  const size = 512;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const r = createRng(73);

  // Rich heritage terracotta-maroon bookcloth
  g.fillStyle = '#6c2f20';
  g.fillRect(0, 0, size, size);

  // Subtle woven linen warp & weft
  for (let y = 0; y < size; y += 2) {
    g.fillStyle = y % 4 === 0 ? 'rgba(255, 224, 195, 0.04)' : 'rgba(26, 9, 5, 0.06)';
    g.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    g.fillStyle = x % 4 === 0 ? 'rgba(255, 224, 195, 0.035)' : 'rgba(26, 9, 5, 0.05)';
    g.fillRect(x, 0, 1, size);
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(235, 196, 158, 0.035)' : 'rgba(24, 8, 4, 0.045)';
    g.fillRect(r() * size, r() * size, 2 + r() * 14, 1);
  }

  // Cloth weave normal map
  const nc = makeCanvas(256);
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const wx = Math.sin(x * Math.PI * 0.5) * 0.14;
      const wy = Math.sin(y * Math.PI * 0.5) * 0.14;
      const idx = (y * 256 + x) * 4;
      nImg.data[idx] = Math.round((wx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((wy * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = 250;
      nImg.data[idx + 3] = 255;
    }
  }
  ng.putImageData(nImg, 0, 0);

  // Front cover embossed typography & restrained antique brass-gold frame
  const fc = makeCanvas(1024, 1360);
  const fg = fc.getContext('2d');
  const pat = fg.createPattern(c, 'repeat');
  fg.fillStyle = pat;
  fg.fillRect(0, 0, 1024, 1360);

  // Subtle edge vignette & spine binding groove shadow on the left side of the cover
  const spineGrad = fg.createLinearGradient(0, 0, 110, 0);
  spineGrad.addColorStop(0, 'rgba(22, 8, 4, 0.42)');
  spineGrad.addColorStop(0.28, 'rgba(22, 8, 4, 0.22)');
  spineGrad.addColorStop(0.45, 'rgba(255, 220, 185, 0.06)');
  spineGrad.addColorStop(0.55, 'rgba(22, 8, 4, 0.18)');
  spineGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  fg.fillStyle = spineGrad;
  fg.fillRect(0, 0, 1024, 1360);

  // Outer vignette
  const vig = fg.createRadialGradient(540, 680, 260, 540, 680, 820);
  vig.addColorStop(0, 'rgba(255, 224, 185, 0.04)');
  vig.addColorStop(1, 'rgba(20, 7, 4, 0.28)');
  fg.fillStyle = vig;
  fg.fillRect(0, 0, 1024, 1360);

  // Debossed double-hairline frame shifted slightly right of the spine hinge groove
  const bx = 94;
  const by = 68;
  const bw = 860;
  const bh = 1224;
  const gold = '#d8b780';
  const goldSoft = 'rgba(216, 183, 128, 0.65)';
  const shadowInk = 'rgba(26, 9, 4, 0.42)';

  const drawFrame = (ox, oy, color) => {
    fg.strokeStyle = color;
    fg.lineWidth = 3;
    fg.strokeRect(bx + ox, by + oy, bw, bh);
    fg.lineWidth = 1.4;
    fg.strokeRect(bx + 15 + ox, by + 15 + oy, bw - 30, bh - 30);
  };
  drawFrame(1, 2, shadowInk);
  drawFrame(0, 0, gold);

  // Subtle corner diamond ornaments
  const corners = [
    [bx + 15, by + 15],
    [bx + bw - 15, by + 15],
    [bx + 15, by + bh - 15],
    [bx + bw - 15, by + bh - 15]
  ];
  fg.fillStyle = gold;
  for (const [cx, cy] of corners) {
    fg.save();
    fg.translate(cx, cy);
    fg.rotate(Math.PI / 4);
    fg.fillRect(-5, -5, 10, 10);
    fg.restore();
  }

  // Subtle horizontal divider emblem above title
  const centerX = bx + bw / 2;
  fg.strokeStyle = goldSoft;
  fg.lineWidth = 1.5;
  fg.beginPath();
  fg.moveTo(centerX - 115, 710);
  fg.lineTo(centerX - 24, 710);
  fg.moveTo(centerX + 24, 710);
  fg.lineTo(centerX + 115, 710);
  fg.stroke();
  fg.fillStyle = gold;
  fg.beginPath();
  fg.arc(centerX, 710, 4.5, 0, Math.PI * 2);
  fg.fill();

  // Brand wordmark with subtle blind-deboss shadow
  fg.textAlign = 'center';
  fg.fillStyle = shadowInk;
  fg.font = 'italic 188px Georgia, "Times New Roman", serif';
  fg.fillText('yog.', centerX + 1, 526);
  fg.fillStyle = '#e7ca96';
  fg.fillText('yog.', centerX, 524);

  fg.fillStyle = gold;
  fg.font = '500 28px Georgia, serif';
  fg.fillText('P H O T O G R A P H Y', centerX, 602);

  fg.fillStyle = '#ebd3a7';
  fg.font = 'normal 54px Georgia, "Times New Roman", serif';
  fg.fillText('The Book of Life', centerX, 804);

  fg.fillStyle = goldSoft;
  fg.font = '21px Arial, Helvetica, sans-serif';
  fg.fillText('V O L U M E  0 1  ·  T H E  W E D D I N G', centerX, 872);

  // Small traditional Marathi/Devanagari motif footer on cover
  fg.fillStyle = 'rgba(216, 183, 128, 0.52)';
  fg.font = '24px Georgia, serif';
  fg.fillText('शुभमंगल', centerX, 1192);

  const clothMap = makeTexture(c, renderer, true);
  clothMap.wrapS = clothMap.wrapT = THREE.RepeatWrapping;
  clothMap.repeat.set(3, 4);
  const clothNormal = makeTexture(nc, renderer, false);
  clothNormal.wrapS = clothNormal.wrapT = THREE.RepeatWrapping;
  clothNormal.repeat.set(8, 10);
  const frontMap = makeTexture(fc, renderer, true);

  return { clothMap, clothNormal, frontMap };
}

/**
 * Generates a softly blurred warm Indian living-room image plane placeholder
 * (replaced automatically when `ASSETS.room` points to `public/assets/room-warm.jpg`).
 * Features a warm glowing brass table lamp on the upper-left, soft golden bokeh,
 * warm cream sheer drapes, and gently defocused home interior silhouettes.
 */
export function room(renderer) {
  const w = 1920;
  const h = 1080;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');

  // Cozy warm Indian living room plaster wall gradient
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#856442');
  bg.addColorStop(0.42, '#644830');
  bg.addColorStop(0.85, '#432e1e');
  bg.addColorStop(1, '#2d1e14');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  g.save();
  g.filter = 'blur(28px)';

  // Soft warm sunlit / lamp-lit sheer curtain alcove on the right
  const curtain = g.createLinearGradient(w * 0.58, 0, w, 0);
  curtain.addColorStop(0, 'rgba(210, 170, 118, 0)');
  curtain.addColorStop(0.32, 'rgba(238, 198, 142, 0.58)');
  curtain.addColorStop(0.78, 'rgba(205, 162, 112, 0.44)');
  curtain.addColorStop(1, 'rgba(116, 82, 52, 0.30)');
  g.fillStyle = curtain;
  g.fillRect(w * 0.56, 0, w * 0.44, h * 0.92);

  for (let i = 0; i < 7; i++) {
    const cx = w * 0.63 + i * 96;
    g.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 174, 0.22)' : 'rgba(84, 56, 34, 0.20)';
    g.fillRect(cx, 0, 48, h * 0.92);
  }

  // Soft defocused carved teak wall unit / framed family photo collage in mid-room
  g.fillStyle = '#473020';
  g.fillRect(w * 0.40, h * 0.16, 260, 290);
  g.fillStyle = '#927250';
  g.fillRect(w * 0.415, h * 0.185, 206, 236);

  g.fillStyle = '#3f2a1b';
  g.fillRect(w * 0.55, h * 0.22, 180, 210);
  g.fillStyle = '#8b6a48';
  g.fillRect(w * 0.565, h * 0.245, 138, 164);

  // Soft sofa / teak sideboard & warm terracotta/ochre cushions in lower third
  g.fillStyle = '#342116';
  g.fillRect(0, h * 0.66, w, h * 0.34);

  g.fillStyle = '#a85a38';
  g.beginPath();
  g.ellipse(w * 0.72, h * 0.68, 165, 92, 0, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#c48642';
  g.beginPath();
  g.ellipse(w * 0.83, h * 0.70, 128, 76, 0, 0, Math.PI * 2);
  g.fill();

  // Warm upper-left table lamp halo (primary light cue matching our 3D key light)
  const lampX = w * 0.20;
  const lampY = h * 0.34;
  const outerGlow = g.createRadialGradient(lampX, lampY, 24, lampX, lampY, 720);
  outerGlow.addColorStop(0, 'rgba(255, 242, 198, 0.98)');
  outerGlow.addColorStop(0.22, 'rgba(250, 200, 124, 0.74)');
  outerGlow.addColorStop(0.54, 'rgba(196, 132, 68, 0.36)');
  outerGlow.addColorStop(1, 'rgba(104, 68, 38, 0)');
  g.fillStyle = outerGlow;
  g.fillRect(0, 0, w, h);

  // Lamp brass stem & warm fabric lampshade silhouette
  g.fillStyle = '#472d1c';
  g.fillRect(lampX - 14, lampY + 95, 28, 320);
  g.fillStyle = '#805732';
  g.beginPath();
  g.ellipse(lampX, lampY + 415, 86, 24, 0, 0, Math.PI * 2);
  g.fill();

  const shade = g.createLinearGradient(lampX, lampY - 110, lampX, lampY + 100);
  shade.addColorStop(0, '#fce0a8');
  shade.addColorStop(0.58, '#fff4cf');
  shade.addColorStop(1, '#e8b064');
  g.fillStyle = shade;
  g.beginPath();
  g.moveTo(lampX - 114, lampY - 98);
  g.lineTo(lampX + 114, lampY - 98);
  g.lineTo(lampX + 162, lampY + 98);
  g.lineTo(lampX - 162, lampY + 98);
  g.closePath();
  g.fill();

  // Subtle warm circular bokeh orbs (shallow depth-of-field warmth)
  const bokehs = [
    [w * 0.10, h * 0.50, 58, 'rgba(255, 222, 148, 0.28)'],
    [w * 0.32, h * 0.44, 42, 'rgba(255, 234, 174, 0.24)'],
    [w * 0.48, h * 0.56, 48, 'rgba(246, 206, 146, 0.18)'],
    [w * 0.64, h * 0.42, 54, 'rgba(255, 226, 168, 0.20)'],
    [w * 0.88, h * 0.36, 66, 'rgba(252, 218, 158, 0.18)']
  ];
  for (const [bx, by, br, col] of bokehs) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(bx, by, br, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  // Gentle warm perimeter vignette so the album stays the crisp focal centerpiece
  const vig = g.createRadialGradient(w * 0.46, h * 0.48, w * 0.26, w * 0.5, h * 0.5, w * 0.74);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(22, 13, 7, 0.38)');
  g.fillStyle = vig;
  g.fillRect(0, 0, w, h);

  const tex = makeTexture(c, renderer, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Generates a lightweight PMREM warm room environment map so wood, brass accents,
 * and matte handmade paper receive physically plausible warm ambient bounce.
 */
export function warmEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#3b2a1d');

  // Warm upper-left table lamp emitter
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdfa4').multiplyScalar(2.4) })
  );
  lamp.position.set(-7, 6, 3);
  envScene.add(lamp);

  // Soft warm cream ceiling bounce
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#d4b68c').multiplyScalar(0.85), side: THREE.DoubleSide })
  );
  ceiling.position.set(0, 9, 0);
  ceiling.rotation.x = Math.PI / 2;
  envScene.add(ceiling);

  // Soft right-side curtain fill
  const fillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#b59066').multiplyScalar(0.65), side: THREE.DoubleSide })
  );
  fillPanel.position.set(9, 3, 2);
  fillPanel.rotation.y = -Math.PI / 2;
  envScene.add(fillPanel);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  lamp.geometry.dispose();
  lamp.material.dispose();
  ceiling.geometry.dispose();
  ceiling.material.dispose();
  fillPanel.geometry.dispose();
  fillPanel.material.dispose();

  return envRT;
}

/**
 * Generates a soft warm-umber contact shadow texture (rounded rectangle gradient)
 * for grounding the book, platform, staircases, photos, and folded card stands.
 */
export function contactShadow(renderer) {
  const size = 256;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  g.clearRect(0, 0, size, size);

  g.save();
  g.filter = 'blur(22px)';
  g.fillStyle = 'rgba(24, 13, 6, 0.85)';
  g.beginPath();
  g.roundRect(38, 38, size - 76, size - 76, 28);
  g.fill();
  g.restore();

  const tex = makeTexture(c, renderer, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function loadImage(path) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = path;
  });
}

const pathOf = (key) => ASSETS[key] || '';

export async function loadOptional(key, renderer, isColor = true) {
  const p = pathOf(key);
  if (!p) return null;
  try {
    const tex = await new THREE.TextureLoader().loadAsync(p);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  } catch (err) {
    console.warn('Optional asset unavailable, using procedural fallback:', key, err);
    return null;
  }
}

/**
 * Creates a dignified, clearly labelled placeholder print (never a fabricated photo).
 */
function placeholderPhoto(label, color) {
  const w = 1024;
  const h = 700;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');

  // Warm archival paper mat tone
  g.fillStyle = '#f5ecd9';
  g.fillRect(0, 0, w, h);

  // Subtle toned warm linen photo field
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#3d261a');
  g.fillStyle = grad;
  g.fillRect(28, 28, w - 56, h - 56);

  // Fine inner archival crop marks
  g.strokeStyle = 'rgba(248, 238, 218, 0.42)';
  g.lineWidth = 1.5;
  g.strokeRect(58, 58, w - 116, h - 116);

  // Subtle editorial crosshair in center
  g.strokeStyle = 'rgba(248, 238, 218, 0.22)';
  g.beginPath();
  g.moveTo(w / 2 - 32, h / 2 - 58);
  g.lineTo(w / 2 + 32, h / 2 - 58);
  g.stroke();

  g.fillStyle = 'rgba(250, 240, 222, 0.92)';
  g.textAlign = 'center';
  g.font = '600 22px Arial, Helvetica, sans-serif';
  g.fillText('PHOTOGRAPH PLACEHOLDER', w / 2, h / 2 - 12);

  g.fillStyle = '#f6e7cb';
  g.font = 'italic 36px Georgia, serif';
  g.fillText(label, w / 2, h / 2 + 38);

  g.fillStyle = 'rgba(246, 231, 203, 0.65)';
  g.font = '18px Arial, Helvetica, sans-serif';
  g.fillText('AWAITING APPROVED STUDIO PHOTOGRAPH', w / 2, h / 2 + 82);

  return c;
}

export async function photoAsset(key, label, color, renderer) {
  let c = placeholderPhoto(label, color);
  if (pathOf(key)) {
    try {
      const im = await loadImage(pathOf(key));
      const w = Math.min(2048, im.width);
      const h = Math.round((im.height * w) / im.width);
      c = makeCanvas(w, h);
      c.getContext('2d').drawImage(im, 0, 0, w, h);
    } catch (err) {
      console.warn('Photo missing, using placeholder:', key, err);
    }
  }
  return {
    canvas: c,
    texture: makeTexture(c, renderer, true),
    url: c.toDataURL('image/png')
  };
}

/**
 * Draws clean, label-free archival figure silhouettes in three authentic postures:
 * - 'standing' (Back row standing group)
 * - 'seated' (Middle row seated figures)
 * - 'edge-seated' (Front row sitting at the edge of the low tiered stage)
 * - 'hero' (Prominent central Bride & Groom)
 */
function buildSilhouettePlaceholder(color, w, h, figureCount = 1, posture = 'standing') {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const count = figureCount;

  const drawStandingFigure = (cx, scale, topY, variant) => {
    const headR = scale * 0.132;
    const headY = topY + headR * 1.15;
    const neckY = headY + headR * 1.02;
    const shoulderY = neckY + scale * 0.04;
    const waistY = topY + scale * 0.54;
    const bottomY = h * 0.968;

    const grad = g.createLinearGradient(cx - scale * 0.35, topY, cx + scale * 0.35, bottomY);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, '#6d4732');
    grad.addColorStop(1, '#4c3021');
    g.fillStyle = grad;

    // Head
    g.beginPath();
    g.ellipse(cx, headY, headR * 0.85, headR * 1.05, 0, 0, Math.PI * 2);
    g.fill();

    if (variant === 'groom') {
      // Maharashtrian pheta / wedding turban crown silhouette
      g.beginPath();
      g.ellipse(cx, headY - headR * 0.62, headR * 1.08, headR * 0.56, -0.08, 0, Math.PI * 2);
      g.fill();
    } else if (variant === 'bride') {
      // Bridal hair bun + subtle veil drape
      g.beginPath();
      g.arc(cx + headR * 0.56, headY - headR * 0.22, headR * 0.42, 0, Math.PI * 2);
      g.fill();
    }

    // Neck
    g.fillRect(cx - headR * 0.32, headY + headR * 0.72, headR * 0.64, scale * 0.07);

    // Traditional garment silhouette (sherwani or saree/lehenga drape)
    const shoulderW = variant === 'groom' ? scale * 0.25 : scale * 0.22;
    const hemW = variant === 'bride' ? scale * 0.36 : scale * 0.25;

    g.beginPath();
    g.moveTo(cx - headR * 0.34, neckY);
    g.quadraticCurveTo(cx - shoulderW * 0.95, shoulderY, cx - shoulderW, shoulderY + scale * 0.14);
    g.quadraticCurveTo(cx - shoulderW * 0.96, waistY, cx - hemW, bottomY);
    g.lineTo(cx + hemW, bottomY);
    g.quadraticCurveTo(cx + shoulderW * 0.96, waistY, cx + shoulderW, shoulderY + scale * 0.14);
    g.quadraticCurveTo(cx + shoulderW * 0.95, shoulderY, cx + headR * 0.34, neckY);
    g.closePath();
    g.fill();

    // Subtle fabric fold & garland hint (no text!)
    g.strokeStyle = 'rgba(248, 237, 214, 0.22)';
    g.lineWidth = Math.max(2, w * 0.004);
    g.beginPath();
    g.moveTo(cx - shoulderW * 0.62, shoulderY + scale * 0.08);
    g.quadraticCurveTo(cx, waistY * 0.88, cx + shoulderW * 0.62, shoulderY + scale * 0.08);
    g.stroke();
  };

  const drawSeatedFigure = (cx, scale, topY, compact = false) => {
    const headR = scale * (compact ? 0.155 : 0.142);
    const headY = topY + headR * 1.15;
    const neckY = headY + headR * 1.02;
    const shoulderY = neckY + scale * 0.04;
    const lapY = topY + scale * (compact ? 0.62 : 0.60);
    const bottomY = h * 0.968;

    const grad = g.createLinearGradient(cx - scale * 0.4, topY, cx + scale * 0.4, bottomY);
    grad.addColorStop(0, color);
    grad.addColorStop(0.6, '#694632');
    grad.addColorStop(1, '#4b2f20');
    g.fillStyle = grad;

    // Head
    g.beginPath();
    g.ellipse(cx, headY, headR * 0.86, headR * 1.05, 0, 0, Math.PI * 2);
    g.fill();

    // Neck
    g.fillRect(cx - headR * 0.32, headY + headR * 0.72, headR * 0.64, scale * 0.065);

    // Seated torso + broader draped lap/crossed legs silhouette
    const shoulderW = scale * 0.26;
    const lapW = scale * (compact ? 0.44 : 0.40);
    g.beginPath();
    g.moveTo(cx - headR * 0.34, neckY);
    g.quadraticCurveTo(cx - shoulderW, shoulderY, cx - shoulderW * 1.04, shoulderY + scale * 0.18);
    g.quadraticCurveTo(cx - lapW * 0.95, lapY, cx - lapW, bottomY - scale * 0.08);
    g.quadraticCurveTo(cx - lapW * 0.92, bottomY, cx - lapW * 0.55, bottomY);
    g.lineTo(cx + lapW * 0.55, bottomY);
    g.quadraticCurveTo(cx + lapW * 0.92, bottomY, cx + lapW, bottomY - scale * 0.08);
    g.quadraticCurveTo(cx + lapW * 0.95, lapY, cx + shoulderW * 1.04, shoulderY + scale * 0.18);
    g.quadraticCurveTo(cx + shoulderW, shoulderY, cx + headR * 0.34, neckY);
    g.closePath();
    g.fill();

    // Subtle seated saree/shawl lap fold accent
    g.strokeStyle = 'rgba(248, 237, 214, 0.22)';
    g.lineWidth = Math.max(2, w * 0.0045);
    g.beginPath();
    g.moveTo(cx - lapW * 0.72, lapY + scale * 0.05);
    g.quadraticCurveTo(cx, lapY + scale * 0.14, cx + lapW * 0.72, lapY + scale * 0.05);
    g.stroke();
  };

  if (count === 2) {
    // Hero Bride & Groom standing together in prominent foreground scale (draw shared base behind garments so there's no seam)
    const unit = Math.min(w * 0.58, h * 0.90);
    g.fillStyle = '#4e3122';
    g.fillRect(w * 0.25, h * 0.82, w * 0.50, h * 0.148);
    drawStandingFigure(w * 0.35, unit * 1.04, h * 0.04, 'groom');
    drawStandingFigure(w * 0.66, unit * 0.98, h * 0.09, 'bride');
  } else if (count === 3) {
    // Back Row Standing family group (shared base behind garments so there's no seam)
    const unit = Math.min(w * 0.34, h * 0.88);
    g.fillStyle = '#503425';
    g.fillRect(w * 0.15, h * 0.74, w * 0.70, h * 0.228);
    drawStandingFigure(w * 0.18, unit * 0.94, h * 0.10, 'family');
    drawStandingFigure(w * 0.39, unit * 1.02, h * 0.04, 'groom');
    drawStandingFigure(w * 0.61, unit * 0.98, h * 0.06, 'bride');
    drawStandingFigure(w * 0.82, unit * 0.92, h * 0.12, 'family');
  } else if (posture === 'seated') {
    const unit = Math.min(w * 0.94, h * 0.90);
    drawSeatedFigure(w * 0.5, unit, h * 0.07, false);
  } else if (posture === 'edge-seated') {
    const unit = Math.min(w * 0.95, h * 0.88);
    drawSeatedFigure(w * 0.5, unit, h * 0.09, true);
  } else {
    const unit = Math.min(w * 0.92, h * 0.90);
    drawStandingFigure(w * 0.5, unit, h * 0.07, 'family');
  }

  return c;
}

/**
 * Samples the opaque alpha mask of a cutout canvas onto a compact grid (`gridW x gridH`)
 * and erodes by 1 cell so extruded perimeter side walls sit neatly inside the crisp white
 * die-cut border with ZERO bridging across air gaps between heads, arms, or multi-person groups.
 */
export function extractAlphaGrid(canvas, gridW = 72, gridH = 96) {
  const tmp = makeCanvas(gridW, gridH);
  const tg = tmp.getContext('2d');
  tg.drawImage(canvas, 0, 0, gridW, gridH);
  const data = tg.getImageData(0, 0, gridW, gridH).data;

  const raw = new Uint8Array(gridW * gridH);
  for (let i = 0; i < gridW * gridH; i++) {
    raw[i] = data[i * 4 + 3] >= 120 ? 1 : 0;
  }

  // Slight 1-cell inward erosion keeps side walls flush inside the white alpha border
  const solid = new Uint8Array(gridW * gridH);
  for (let y = 1; y < gridH - 1; y++) {
    for (let x = 1; x < gridW - 1; x++) {
      const idx = y * gridW + x;
      if (
        raw[idx] &&
        raw[idx - 1] &&
        raw[idx + 1] &&
        raw[idx - gridW] &&
        raw[idx + gridW]
      ) {
        solid[idx] = 1;
      }
    }
  }
  return { gridW, gridH, solid };
}

/**
 * Finds the tight opaque bounding box of a loaded transparent PNG so excess
 * empty margin is trimmed and feet rest flush on the step surface.
 */
function getOpaqueBounds(img) {
  const probeMax = 512;
  const scale = Math.min(1, probeMax / Math.max(img.width, img.height));
  const pw = Math.max(1, Math.round(img.width * scale));
  const ph = Math.max(1, Math.round(img.height * scale));
  const c = makeCanvas(pw, ph);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, pw, ph);
  const data = g.getImageData(0, 0, pw, ph).data;

  let minX = pw;
  let minY = ph;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      if (data[(y * pw + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { sx: 0, sy: 0, sw: img.width, sh: img.height };
  }

  // Convert back to source image pixel coordinates with 2px safety bleed
  const inv = 1 / scale;
  const sx = Math.max(0, Math.floor(minX * inv) - 2);
  const sy = Math.max(0, Math.floor(minY * inv) - 2);
  const ex = Math.min(img.width, Math.ceil((maxX + 1) * inv) + 2);
  const ey = Math.min(img.height, Math.ceil((maxY + 1) * inv) + 2);
  return { sx, sy, sw: Math.max(1, ex - sx), sh: Math.max(1, ey - sy) };
}

/**
 * Loads a transparent PNG cutout from `/public/cutouts/` (falling back cleanly to a
 * label-free archival silhouette if the file is not supplied yet):
 * - Auto-trims transparent padding so feet sit flush on the step.
 * - Scales proportionally from the layer's configured `height` (preserving natural aspect).
 * - Automatically generates a thin, even white die-cut cardstock border around the alpha silhouette.
 * - Uses sRGB colour, mipmaps, and max anisotropic filtering for sharp faces and saree colours.
 * - Extracts the pixel-boundary alpha grid for ~1 mm extruded cardstock thickness.
 */
export async function cutAsset(
  key,
  label,
  color,
  fallbackAspect,
  renderer,
  figureCount = 1,
  posture = 'standing',
  targetHeight = 1.4,
  maxWidth = null,
  liteMode = false
) {
  const workH = liteMode ? 1024 : 1536;
  const borderPx = Math.max(14, Math.round(workH * 0.0115)); // Even, crisp thin white die-cut border
  const margin = borderPx + 6;

  let loadedImg = null;
  if (pathOf(key)) {
    try {
      loadedImg = await loadImage(pathOf(key));
    } catch {
      loadedImg = null;
    }
  }

  let src;
  let w;
  let h = workH;
  let worldHeight = targetHeight;
  let worldWidth = targetHeight * fallbackAspect;

  if (loadedImg && loadedImg.naturalWidth > 0 && loadedImg.naturalHeight > 0) {
    const { sx, sy, sw, sh } = getOpaqueBounds(loadedImg);
    const trueAspect = sw / sh;
    worldWidth = worldHeight * trueAspect;
    if (maxWidth && worldWidth > maxWidth) {
      const shrink = maxWidth / worldWidth;
      worldWidth *= shrink;
      worldHeight *= shrink;
    }

    const innerH = workH - margin * 2;
    const innerW = Math.max(256, Math.round(innerH * trueAspect));
    w = innerW + margin * 2;
    src = makeCanvas(w, h);
    const sg = src.getContext('2d');
    sg.imageSmoothingEnabled = true;
    sg.imageSmoothingQuality = 'high';
    // Feet align directly to bottom margin so the card rests flush on the step
    sg.drawImage(loadedImg, sx, sy, sw, sh, margin, h - margin - innerH, innerW, innerH);
  } else {
    w = Math.max(384, Math.round(h * fallbackAspect));
    src = buildSilhouettePlaceholder(color, w, h, figureCount, posture);
  }

  // Automatic even white die-cut cardstock outline from the actual alpha channel
  const out = makeCanvas(w, h);
  const og = out.getContext('2d');
  const mask = makeCanvas(w, h);
  const mg = mask.getContext('2d');
  mg.drawImage(src, 0, 0);
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = '#faf4e6'; // Warm matte archival cardstock white
  mg.fillRect(0, 0, w, h);

  // Two concentric rings of alpha dilation ensure a smooth, even die-cut outline with zero jagged steps
  const outerSteps = 36;
  for (let i = 0; i < outerSteps; i++) {
    const a = (i / outerSteps) * Math.PI * 2;
    og.drawImage(mask, Math.cos(a) * borderPx, Math.sin(a) * borderPx);
  }
  const midSteps = 18;
  for (let i = 0; i < midSteps; i++) {
    const a = (i / midSteps) * Math.PI * 2;
    og.drawImage(mask, Math.cos(a) * (borderPx * 0.52), Math.sin(a) * (borderPx * 0.52));
  }
  og.drawImage(src, 0, 0);

  const alphaGrid = extractAlphaGrid(out);
  return {
    canvas: out,
    texture: makeTexture(out, renderer, true),
    url: out.toDataURL('image/png'),
    alphaGrid,
    worldWidth,
    worldHeight,
    isPhoto: Boolean(loadedImg)
  };
}

/**
 * Helper: adds a crisp thin white die-cut paper margin around any drawn alpha canvas.
 */
function addDieCutPaperBorder(srcCanvas, borderPx = 4) {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const out = makeCanvas(w, h);
  const og = out.getContext('2d');
  const mask = makeCanvas(w, h);
  const mg = mask.getContext('2d');
  mg.drawImage(srcCanvas, 0, 0);
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = '#f8f1e1';
  mg.fillRect(0, 0, w, h);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    og.drawImage(mask, Math.cos(a) * borderPx, Math.sin(a) * borderPx);
  }
  og.drawImage(srcCanvas, 0, 0);
  return out;
}

/**
 * Helper: draws a printed illustrated marigold blossom rosette onto a 2D canvas context.
 */
function drawPrintedMarigold(g, cx, cy, r, deep = false) {
  const outer = deep ? '#c95c16' : '#e48d22';
  const mid = deep ? '#e07a1f' : '#f2ae35';
  const center = deep ? '#a84210' : '#d67418';

  // Scalloped outer petals
  g.fillStyle = outer;
  const petals = 10;
  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * Math.PI * 2;
    g.beginPath();
    g.arc(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.46, 0, Math.PI * 2);
    g.fill();
  }
  // Inner warm saffron petals
  g.fillStyle = mid;
  for (let p = 0; p < 7; p++) {
    const a = (p / 7) * Math.PI * 2 + 0.3;
    g.beginPath();
    g.arc(cx + Math.cos(a) * r * 0.24, cy + Math.sin(a) * r * 0.24, r * 0.34, 0, Math.PI * 2);
    g.fill();
  }
  // Center heart
  g.fillStyle = center;
  g.beginPath();
  g.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  g.fill();
}

/**
 * Generates crisp printed paper-craft textures for every architectural pop-up card:
 * pillars, scalloped canopy valance + roof, die-cut marigold strips, balustrades,
 * stair risers/treads, and flat die-cut floral urns.
 */
export function papercraftTextures(renderer) {
  // 1. Printed Pillar Card Face (flat cream card with illustrated fluted Indian mandap column)
  const pC = makeCanvas(256, 1280);
  const pg = pC.getContext('2d');
  pg.fillStyle = '#f4ebd7';
  pg.fillRect(0, 0, 256, 1280);
  // Subtle warm vertical card edge shading
  const pShade = pg.createLinearGradient(0, 0, 256, 0);
  pShade.addColorStop(0, 'rgba(130, 96, 62, 0.22)');
  pShade.addColorStop(0.16, 'rgba(255, 250, 240, 0.08)');
  pShade.addColorStop(0.84, 'rgba(255, 250, 240, 0.05)');
  pShade.addColorStop(1, 'rgba(120, 86, 54, 0.24)');
  pg.fillStyle = pShade;
  pg.fillRect(0, 0, 256, 1280);

  // Carved capital & base plinth printed details
  pg.fillStyle = '#a34a31';
  pg.fillRect(14, 24, 228, 44);
  pg.fillRect(14, 1200, 228, 56);
  pg.fillStyle = '#d49a44';
  pg.fillRect(20, 74, 216, 16);
  pg.fillRect(20, 1180, 216, 16);

  // Printed fluted shaft lines & subtle hand-drawn lotus arches
  pg.strokeStyle = 'rgba(148, 108, 68, 0.45)';
  pg.lineWidth = 3;
  for (const fx of [48, 92, 128, 164, 208]) {
    pg.beginPath();
    pg.moveTo(fx, 104);
    pg.lineTo(fx, 1164);
    pg.stroke();
  }
  // Decorative printed terracotta & saffron bands mid-column
  for (const by of [280, 620, 940]) {
    pg.fillStyle = '#a84c32';
    pg.fillRect(18, by, 220, 24);
    pg.fillStyle = '#e29a32';
    pg.fillRect(22, by + 28, 212, 12);
    // Tiny printed marigold dots along the band
    for (let dx = 42; dx <= 214; dx += 42) {
      drawPrintedMarigold(pg, dx, by + 12, 11, dx % 84 === 0);
    }
  }
  // Delicate lotus petal motif at base
  pg.strokeStyle = '#9a472f';
  pg.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const lx = 44 + i * 56;
    pg.beginPath();
    pg.moveTo(lx - 22, 1180);
    pg.quadraticCurveTo(lx, 1126, lx + 22, 1180);
    pg.stroke();
  }
  // Crisp hairline frame
  pg.strokeStyle = 'rgba(132, 92, 54, 0.55)';
  pg.lineWidth = 4;
  pg.strokeRect(8, 8, 240, 1264);

  // 2. Printed Canopy Roof Top Panel (thin cream cardstock with quiet terracotta frame)
  const rC = makeCanvas(1024, 512);
  const rg = rC.getContext('2d');
  rg.fillStyle = '#f3ead5';
  rg.fillRect(0, 0, 1024, 512);
  rg.strokeStyle = '#9e442c';
  rg.lineWidth = 10;
  rg.strokeRect(24, 24, 976, 464);
  rg.strokeStyle = '#c89242';
  rg.lineWidth = 3;
  rg.strokeRect(44, 44, 936, 424);
  // Subtle printed central lotus mandala linework
  rg.strokeStyle = 'rgba(158, 68, 44, 0.24)';
  rg.lineWidth = 2;
  rg.beginPath();
  rg.ellipse(512, 256, 180, 96, 0, 0, Math.PI * 2);
  rg.stroke();
  rg.beginPath();
  rg.ellipse(512, 256, 120, 62, 0, 0, Math.PI * 2);
  rg.stroke();

  // 3. Die-Cut Printed Scalloped Canopy Valance + Printed Marigold Swags (transparent alpha PNG!)
  const vRaw = makeCanvas(1536, 420);
  const vg = vRaw.getContext('2d');
  const topBandH = 128;

  // Printed cream + terracotta top frieze
  vg.fillStyle = '#f5ecd9';
  vg.fillRect(14, 10, 1508, topBandH);
  vg.fillStyle = '#9d432b';
  vg.fillRect(14, 10, 1508, 72);
  vg.fillStyle = '#d79e46';
  vg.fillRect(14, 82, 1508, 12);

  // Delicate printed scalloped bottom edge of the paper canopy valance
  const numScallops = 18;
  const scW = 1508 / numScallops;
  for (let i = 0; i < numScallops; i++) {
    const scx = 14 + (i + 0.5) * scW;
    vg.fillStyle = '#f5ecd9';
    vg.beginPath();
    vg.arc(scx, topBandH + 4, scW * 0.50, 0, Math.PI);
    vg.fill();
    vg.strokeStyle = '#9d432b';
    vg.lineWidth = 3;
    vg.beginPath();
    vg.arc(scx, topBandH + 4, scW * 0.42, 0.12 * Math.PI, 0.88 * Math.PI);
    vg.stroke();
  }

  // Printed die-cut catenary marigold swags + mango leaves hanging directly from the paper valance
  const swags = 3;
  for (let s = 0; s < swags; s++) {
    const x0 = 54 + s * ((1428) / swags);
    const x1 = 54 + (s + 1) * ((1428) / swags);
    const steps = 15;
    for (let b = 0; b <= steps; b++) {
      const u = b / steps;
      const fx = x0 + (x1 - x0) * u;
      const fy = topBandH + 22 + Math.sin(u * Math.PI) * 145;
      // Mango leaf printed behind flower
      if (b % 2 === 1) {
        vg.save();
        vg.translate(fx, fy + 20);
        vg.rotate((u - 0.5) * 0.65);
        vg.fillStyle = '#536c3b';
        vg.beginPath();
        vg.ellipse(0, 0, 11, 24, 0, 0, Math.PI * 2);
        vg.fill();
        vg.restore();
      }
      drawPrintedMarigold(vg, fx, fy, 26, (b + s) % 3 === 0);
    }
  }
  // Vertical printed marigold corner tassels
  for (const tx of [48, 1488]) {
    for (let k = 0; k < 7; k++) {
      drawPrintedMarigold(vg, tx, topBandH + 34 + k * 38, 22, k % 2 === 0);
    }
  }
  const vOut = addDieCutPaperBorder(vRaw, 5);

  // 4. Narrow Die-Cut Printed Marigold Garland Card Strip (front stage border)
  const gRaw = makeCanvas(1280, 196);
  const gg = gRaw.getContext('2d');
  // Subtle continuous cream base tab along the very bottom so it folds cleanly from the page
  gg.fillStyle = '#efe4cd';
  gg.fillRect(18, 152, 1244, 34);
  const gCount = 24;
  for (let i = 0; i < gCount; i++) {
    const gx = 36 + (i + 0.5) * (1208 / gCount);
    const gy = 104 + Math.sin((i / gCount) * Math.PI * 4) * 16;
    // Printed mango leaves fanning behind blossoms
    gg.save();
    gg.translate(gx, gy - 26);
    gg.rotate((i % 2 === 0 ? -1 : 1) * 0.35);
    gg.fillStyle = '#556e3d';
    gg.beginPath();
    gg.ellipse(0, 0, 13, 30, 0, 0, Math.PI * 2);
    gg.fill();
    gg.restore();
    drawPrintedMarigold(gg, gx, gy, 31, i % 3 === 0);
  }
  const gOut = addDieCutPaperBorder(gRaw, 5);

  // 5. Die-Cut Printed Paper Balustrade Card (open alpha gaps between carved paper balusters!)
  const balRaw = makeCanvas(768, 384);
  const bg = balRaw.getContext('2d');
  const railDark = '#8d5b37';
  const railLight = '#c49668';
  // Bottom base rail & top handrail
  bg.fillStyle = railDark;
  bg.fillRect(14, 326, 740, 44);
  bg.fillRect(10, 26, 748, 42);
  bg.fillStyle = railLight;
  bg.fillRect(14, 332, 740, 12);
  bg.fillRect(10, 32, 748, 12);
  // Subtle middle decorative bar
  bg.fillStyle = '#e7d6b6';
  bg.fillRect(24, 186, 720, 18);
  bg.strokeStyle = railDark;
  bg.lineWidth = 3;
  bg.strokeRect(24, 186, 720, 18);

  // Carved Indian turned balusters with real open transparent cut-outs between them
  const posts = 8;
  for (let i = 0; i < posts; i++) {
    const px = 38 + (i * 692) / (posts - 1);
    const isEnd = i === 0 || i === posts - 1;
    const pw = isEnd ? 38 : 22;
    bg.fillStyle = railDark;
    bg.fillRect(px - pw / 2, 62, pw, 270);
    bg.fillStyle = railLight;
    bg.fillRect(px - pw * 0.24, 68, pw * 0.42, 256);
    if (!isEnd) {
      // Turned vase swell in center of baluster
      bg.fillStyle = railDark;
      bg.beginPath();
      bg.ellipse(px, 195, pw * 0.85, 32, 0, 0, Math.PI * 2);
      bg.fill();
    } else {
      // Small carved newel finial cap
      bg.fillStyle = '#a46d44';
      bg.beginPath();
      bg.arc(px, 24, 18, 0, Math.PI * 2);
      bg.fill();
    }
  }
  const balOut = addDieCutPaperBorder(balRaw, 4);

  // 6. Die-Cut Printed Paper Flower Urn (Kalash) Card
  const uRaw = makeCanvas(280, 360);
  const ug = uRaw.getContext('2d');
  // Printed brass & terracotta kalash pot
  ug.fillStyle = '#c59245';
  ug.fillRect(82, 296, 116, 46);
  ug.fillStyle = '#9e432b';
  ug.beginPath();
  ug.ellipse(140, 236, 76, 68, 0, 0, Math.PI * 2);
  ug.fill();
  ug.fillStyle = '#d39c4c';
  ug.fillRect(92, 168, 96, 26);
  // Printed mango leaves fanning out
  for (let i = -2; i <= 2; i++) {
    ug.save();
    ug.translate(140 + i * 24, 134);
    ug.rotate(i * 0.28);
    ug.fillStyle = '#546e3c';
    ug.beginPath();
    ug.ellipse(0, 0, 16, 44, 0, 0, Math.PI * 2);
    ug.fill();
    ug.restore();
  }
  // Printed marigold crown
  drawPrintedMarigold(ug, 140, 96, 36, false);
  drawPrintedMarigold(ug, 102, 128, 28, true);
  drawPrintedMarigold(ug, 178, 128, 28, true);
  drawPrintedMarigold(ug, 140, 136, 30, false);
  const uOut = addDieCutPaperBorder(uRaw, 5);

  // 7. Printed Platform / Step Card Texture (warm cream card with subtle terracotta trim & crease lines)
  const stC = makeCanvas(512, 256);
  const sg = stC.getContext('2d');
  sg.fillStyle = '#f3ead6';
  sg.fillRect(0, 0, 512, 256);
  sg.fillStyle = '#a3462e';
  sg.fillRect(0, 18, 512, 18);
  sg.fillRect(0, 220, 512, 18);
  sg.strokeStyle = 'rgba(158, 116, 72, 0.45)';
  sg.lineWidth = 2;
  sg.strokeRect(8, 8, 496, 240);

  return {
    pillar: makeTexture(pC, renderer, true),
    canopyRoof: makeTexture(rC, renderer, true),
    canopyValance: makeTexture(vOut, renderer, true),
    garlandStrip: makeTexture(gOut, renderer, true),
    railing: makeTexture(balOut, renderer, true),
    flowerUrn: makeTexture(uOut, renderer, true),
    stepCard: makeTexture(stC, renderer, true)
  };
}

/**
 * Creates archival spread page artwork with warm edge darkening, subtle central spine
 * gutter shadow, restrained double borders, and editorial folio markings.
 */
export function pageArtwork(basePaperCanvas, spread, side, renderer) {
  const w = 1024;
  const h = 1350;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');

  g.drawImage(basePaperCanvas, 0, 0, w, h);

  // Subtle paper-edge darkening around outer perimeter
  const edgeGrad = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, h * 0.72);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, 'rgba(116, 86, 52, 0.14)');
  g.fillStyle = edgeGrad;
  g.fillRect(0, 0, w, h);

  // Restrained double archival frame
  g.strokeStyle = 'rgba(138, 105, 68, 0.55)';
  g.lineWidth = 2.5;
  g.strokeRect(42, 42, w - 84, h - 84);
  g.strokeStyle = spread.color + '88';
  g.lineWidth = 1.2;
  g.strokeRect(54, 54, w - 108, h - 108);

  // Subtle corner motif ticks
  const m = 54;
  const tick = 18;
  g.strokeStyle = spread.color + 'aa';
  g.lineWidth = 2;
  const corners = [
    [m, m, 1, 1],
    [w - m, m, -1, 1],
    [m, h - m, 1, -1],
    [w - m, h - m, -1, -1]
  ];
  for (const [cx, cy, dx, dy] of corners) {
    g.beginPath();
    g.moveTo(cx, cy + dy * tick);
    g.lineTo(cx, cy);
    g.lineTo(cx + dx * tick, cy);
    g.stroke();
  }

  // Quiet editorial running header & folio
  g.fillStyle = 'rgba(112, 74, 46, 0.72)';
  g.font = '600 18px Georgia, serif';
  if (side === 'left') {
    g.textAlign = 'left';
    g.fillText('YOG PHOTOGRAPHY', 78, 92);
    g.font = '15px Arial, Helvetica, sans-serif';
    g.fillText(`${spread.folio}  ·  THE BOOK OF LIFE`, 78, h - 76);
  } else {
    g.textAlign = 'right';
    g.fillText(spread.title.toUpperCase(), w - 78, 92);
    g.font = '15px Arial, Helvetica, sans-serif';
    g.fillText(`${spread.subtitle}`, w - 78, h - 76);
  }

  // Authentic central binding gutter shadow (darkens softly right along the spine edge)
  const gutter = g.createLinearGradient(0, 0, w, 0);
  if (side === 'left') {
    gutter.addColorStop(0, 'rgba(72, 46, 24, 0.14)');
    gutter.addColorStop(0.08, 'rgba(0,0,0,0)');
    gutter.addColorStop(0.84, 'rgba(0,0,0,0)');
    gutter.addColorStop(0.95, 'rgba(66, 38, 18, 0.18)');
    gutter.addColorStop(1, 'rgba(46, 25, 11, 0.42)');
  } else {
    gutter.addColorStop(0, 'rgba(46, 25, 11, 0.42)');
    gutter.addColorStop(0.05, 'rgba(66, 38, 18, 0.18)');
    gutter.addColorStop(0.16, 'rgba(0,0,0,0)');
    gutter.addColorStop(0.92, 'rgba(0,0,0,0)');
    gutter.addColorStop(1, 'rgba(72, 46, 24, 0.14)');
  }
  g.fillStyle = gutter;
  g.fillRect(0, 0, w, h);

  return {
    canvas: c,
    texture: makeTexture(c, renderer, true)
  };
}

/**
 * Composites a flat printed photograph onto a page artwork canvas for the curling leaf.
 *
 * When `forUnderside === true` (material index 3, the `-y` face of the curling BoxGeometry),
 * rotates the composed canvas 180° so that when the turning leaf flips onto the left side,
 * both X (spine vs outer edge) and Z (top vs bottom) align pixel-for-pixel with the
 * stationary left page!
 */
export function printedPage(baseArtCanvas, photoObj, photoConfig, pageWidth, pageDepth, renderer, side, forUnderside = false) {
  const w = baseArtCanvas.width;
  const h = baseArtCanvas.height;
  const comp = makeCanvas(w, h);
  const g = comp.getContext('2d');
  g.drawImage(baseArtCanvas, 0, 0);

  if (photoObj && photoConfig) {
    // Map world position of photo on left (-W..0) or right (0..W) page into canvas pixel coords
    const localX = side === 'left'
      ? (photoConfig.position[0] + pageWidth) / pageWidth
      : photoConfig.position[0] / pageWidth;
    const localZ = (photoConfig.position[2] + pageDepth / 2) / pageDepth;
    const pw = (photoConfig.size[0] / pageWidth) * w;
    const ph = (photoConfig.size[1] / pageDepth) * h;
    const cx = localX * w;
    const cy = localZ * h;

    g.save();
    g.translate(cx, cy);
    g.rotate(-photoConfig.rotation);
    // Soft printed contact shadow
    g.fillStyle = 'rgba(32, 18, 9, 0.22)';
    g.fillRect(-pw / 2 - 12 + 4, -ph / 2 - 12 + 6, pw + 24, ph + 24);
    // Cream archival mount border
    g.fillStyle = '#f6eedb';
    g.fillRect(-pw / 2 - 12, -ph / 2 - 12, pw + 24, ph + 24);
    g.drawImage(photoObj.canvas, -pw / 2, -ph / 2, pw, ph);
    g.restore();
  }

  if (!forUnderside) {
    return makeTexture(comp, renderer, true);
  }

  // Flip 180° for BoxGeometry -Y face so the underside aligns seamlessly when landed on the left
  const flipped = makeCanvas(w, h);
  const fg = flipped.getContext('2d');
  fg.translate(w, h);
  fg.scale(-1, -1);
  fg.drawImage(comp, 0, 0);
  return makeTexture(flipped, renderer, true);
}

/**
 * Loads the Poly Haven CC0 interior HDRI (`wooden_lounge_1k.hdr`) through PMREMGenerator
 * for physically plausible environment lighting and metallic gold-foil reflections.
 * Falls back cleanly to procedural `warmEnvironment(renderer)` if unavailable.
 */
export async function loadHdriEnvironment(renderer) {
  const hdriPath = ASSETS.hdri;
  if (!hdriPath) return warmEnvironment(renderer);
  try {
    const rgbe = new RGBELoader();
    const hdrTex = await rgbe.loadAsync(hdriPath);
    hdrTex.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(hdrTex);
    hdrTex.dispose();
    pmrem.dispose();
    return envRT;
  } catch (err) {
    console.warn('HDRI unavailable, falling back to procedural warm environment:', err);
    return warmEnvironment(renderer);
  }
}

/**
 * Loads Poly Haven CC0 dark walnut wood PBR maps (`dark_wood`, 2K desktop / 1K mobile)
 * with accurate real-world square UV scaling for the 28 × 14.2 tabletop (no stretched streaks).
 */
export async function loadWalnutTablePBR(renderer, useLowRes = false) {
  const diffKey = useLowRes ? 'woodMobile' : 'wood';
  const norKey = useLowRes ? 'woodNorMobile' : 'woodNor';
  const roughKey = useLowRes ? 'woodRoughMobile' : 'woodRough';

  const [map, normalMap, roughnessMap] = await Promise.all([
    loadOptional(diffKey, renderer, true),
    loadOptional(norKey, renderer, false),
    loadOptional(roughKey, renderer, false)
  ]);

  if (map && normalMap && roughnessMap) {
    // Tabletop is 28 × 14.2 (aspect ~1.97:1) -> exact 1:1 square texel ratio (no wood streak stretching)
    for (const t of [map, normalMap, roughnessMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3.6, 1.82);
      t.anisotropy = Math.min(useLowRes ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
    }
    return { map, normalMap, roughnessMap, isRealPBR: true };
  }

  return { ...wood(renderer), isRealPBR: false };
}

/**
 * Generates an uneven, slightly off-white stacked paper edge PBR map set
 * (albedo + horizontal sheet-striation normal map + matte roughness map)
 * for the bowed page block fore-edge, head, and tail.
 */
export function pageBlockEdgePBR(renderer, useLowRes = false) {
  const w = useLowRes ? 512 : 1024;
  const h = useLowRes ? 256 : 512;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rc = makeCanvas(w, h);
  const rg = rc.getContext('2d');
  const r = createRng(311);

  // Warm archival off-white paper base
  g.fillStyle = '#ebe1cc';
  g.fillRect(0, 0, w, h);
  rg.fillStyle = 'rgb(238, 238, 238)';
  rg.fillRect(0, 0, w, h);

  const heightRows = new Float32Array(h);
  const numLeaves = useLowRes ? 76 : 148;
  const leafSpan = h / numLeaves;

  // Render hundreds of fine uneven stacked paper sheets + subtle Smyth-sewn signature seams
  for (let i = 0; i < numLeaves; i++) {
    const y0 = Math.floor(i * leafSpan);
    const y1 = Math.max(y0 + 1, Math.floor((i + 1) * leafSpan));
    const isSigGap = i > 0 && i % 11 === 0;
    const toneJitter = (r() - 0.5) * 26;
    const edgeShade = isSigGap ? -52 : (r() - 0.45) * 20;
    const baseR = clampByte(234 + toneJitter + edgeShade);
    const baseG = clampByte(223 + toneJitter * 0.96 + edgeShade * 1.05);
    const baseB = clampByte(200 + toneJitter * 0.90 + edgeShade * 1.14);

    g.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
    g.fillRect(0, y0, w, y1 - y0);

    // Slight organic horizontal wave along each individual sheet edge
    const waveAmp = 0.7 + r() * 1.2;
    const wavePhase = r() * Math.PI * 2;
    g.strokeStyle = isSigGap
      ? 'rgba(62, 40, 22, 0.62)'
      : `rgba(98, 74, 48, ${0.18 + r() * 0.24})`;
    g.lineWidth = isSigGap ? 1.8 : 1.0;
    g.beginPath();
    for (let x = 0; x <= w; x += 32) {
      const yy = y0 + Math.sin((x / w) * Math.PI * 3 + wavePhase) * waveAmp;
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();

    const rowHeight = isSigGap ? 0.12 : 0.55 + r() * 0.42;
    for (let y = y0; y < Math.min(h, y1); y++) {
      heightRows[y] = y === y0 ? rowHeight * 0.62 : rowHeight;
    }

    // Matte roughness variation (0.88–0.98)
    const rv = clampByte(isSigGap ? 252 : 226 + r() * 24);
    rg.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rg.fillRect(0, y0, w, y1 - y0);
  }

  // Subtle ambient darkening near top & bottom cover overhang shadow + gentle handling patina
  const topBotAO = g.createLinearGradient(0, 0, 0, h);
  topBotAO.addColorStop(0, 'rgba(64, 42, 24, 0.36)');
  topBotAO.addColorStop(0.10, 'rgba(64, 42, 24, 0.06)');
  topBotAO.addColorStop(0.50, 'rgba(255, 248, 234, 0.03)');
  topBotAO.addColorStop(0.90, 'rgba(64, 42, 24, 0.06)');
  topBotAO.addColorStop(1, 'rgba(64, 42, 24, 0.34)');
  g.fillStyle = topBotAO;
  g.fillRect(0, 0, w, h);

  // Subtle horizontal fiber & uneven deckle grain
  for (let i = 0; i < (useLowRes ? 900 : 2200); i++) {
    const px = r() * w;
    const py = r() * h;
    g.fillStyle = r() > 0.5 ? 'rgba(130, 104, 74, 0.07)' : 'rgba(255, 250, 240, 0.09)';
    g.fillRect(px, py, 6 + r() * 24, 1);
  }

  // Tangent-space normal map capturing crisp horizontal paper leaf ridges
  const nc = makeCanvas(w, h);
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(w, h);
  const d = nImg.data;
  for (let y = 0; y < h; y++) {
    const hUp = heightRows[(y - 1 + h) % h];
    const hDn = heightRows[(y + 1) % h];
    const baseDy = (hDn - hUp) * 1.45; // OpenGL +G = up
    for (let x = 0; x < w; x++) {
      const microDx = (Math.sin(x * 0.13 + y * 0.37) * 0.08);
      const dy = baseDy + Math.sin(x * 0.05 + y * 0.25) * 0.06;
      const len = Math.hypot(microDx, dy, 1);
      const idx = (y * w + x) * 4;
      d[idx] = Math.round(((microDx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ng.putImageData(nImg, 0, 0);

  const map = makeTexture(c, renderer, true);
  const normalMap = makeTexture(nc, renderer, false);
  const roughnessMap = makeTexture(rc, renderer, false);
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  return { map, normalMap, roughnessMap };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Draws the Yog Photography embossed cover artwork (border, corner diamonds, divider,
 * typography, Marathi footer) into a clean high-resolution mask canvas so we can drive
 * metallic gold foil albedo, uneven foil roughness, metalness=1, and debossed leather normals.
 */
function drawCoverFoilArtwork(w, h) {
  const maskCanvas = makeCanvas(w, h);
  const fg = maskCanvas.getContext('2d');
  const sx = w / 1024;
  const sy = h / 1224;

  fg.save();
  fg.scale(sx, sy);

  // Double-hairline frame shifted slightly right of the spine hinge groove
  const bx = 98;
  const by = 66;
  const bw = 852;
  const bh = 1092;

  fg.strokeStyle = '#ffffff';
  fg.lineWidth = 3.2;
  fg.strokeRect(bx, by, bw, bh);
  fg.lineWidth = 1.5;
  fg.strokeRect(bx + 15, by + 15, bw - 30, bh - 30);

  // Subtle corner diamond ornaments
  const corners = [
    [bx + 15, by + 15],
    [bx + bw - 15, by + 15],
    [bx + 15, by + bh - 15],
    [bx + bw - 15, by + bh - 15]
  ];
  fg.fillStyle = '#ffffff';
  for (const [cx, cy] of corners) {
    fg.save();
    fg.translate(cx, cy);
    fg.rotate(Math.PI / 4);
    fg.fillRect(-5.2, -5.2, 10.4, 10.4);
    fg.restore();
  }

  // Horizontal divider emblem
  const centerX = bx + bw / 2;
  fg.lineWidth = 1.8;
  fg.beginPath();
  fg.moveTo(centerX - 118, 636);
  fg.lineTo(centerX - 24, 636);
  fg.moveTo(centerX + 24, 636);
  fg.lineTo(centerX + 118, 636);
  fg.stroke();
  fg.beginPath();
  fg.arc(centerX, 636, 4.8, 0, Math.PI * 2);
  fg.fill();

  // Brand wordmark & title (exact same copy and editorial hierarchy)
  fg.textAlign = 'center';
  fg.font = 'italic 192px Georgia, "Times New Roman", serif';
  fg.fillText('yog.', centerX, 464);

  fg.font = '500 28px Georgia, serif';
  fg.fillText('P H O T O G R A P H Y', centerX, 538);

  fg.font = 'normal 55px Georgia, "Times New Roman", serif';
  fg.fillText('The Book of Life', centerX, 728);

  fg.font = '600 21px Arial, Helvetica, sans-serif';
  fg.fillText('V O L U M E  0 1  ·  T H E  W E D D I N G', centerX, 794);

  fg.font = '25px Georgia, serif';
  fg.fillText('शुभमंगल', centerX, 1074);

  fg.restore();
  return maskCanvas;
}

/**
 * Loads Poly Haven CC0 leather (`brown_leather`, 2K desktop / 1K mobile) and synthesizes:
 * 1. Binding leather PBR (`bindingMap`, `bindingNormal`, `bindingRoughness`) for spine,
 *    back cover, bevels, and raised spine bands — rich warm oxblood-chestnut heritage leather.
 * 2. Front cover master PBR (`frontMap`, `frontNormal`, `frontRoughness`, `frontMetalness`)
 *    combining real leather grain, edge/corner darkening & patina, French hinge groove,
 *    debossed tangent-space normal impression, and true metallic gold foil (`metalness = 1`)
 *    with uneven micro-mottled low roughness (`0.14–0.34`).
 */
export async function loadLeatherCoverPBR(renderer, useLowRes = false) {
  const diffPath = useLowRes ? ASSETS.leatherDiffMobile : ASSETS.leatherDiff;
  const norPath = useLowRes ? ASSETS.leatherNorMobile : ASSETS.leatherNor;
  const roughPath = useLowRes ? ASSETS.leatherRoughMobile : ASSETS.leatherRough;

  try {
    const [diffImg, norImg, roughImg] = await Promise.all([
      loadImage(diffPath),
      loadImage(norPath),
      loadImage(roughPath)
    ]);

    const r = createRng(521);

    // --- A. Binding Leather (seamless tileable oxblood-mahogany leather for spine, back & bevels) ---
    const bSize = useLowRes ? 512 : 1024;
    const bDiffC = makeCanvas(bSize, bSize);
    const bg = bDiffC.getContext('2d');
    bg.drawImage(diffImg, 0, 0, bSize, bSize);
    // Warm heritage oxblood-burgundy leather dye glaze (keeps every pore & natural grain shift)
    bg.globalCompositeOperation = 'multiply';
    bg.fillStyle = '#9b4b3c';
    bg.fillRect(0, 0, bSize, bSize);
    bg.globalCompositeOperation = 'soft-light';
    bg.fillStyle = '#6c2419';
    bg.fillRect(0, 0, bSize, bSize);
    bg.globalCompositeOperation = 'source-over';

    const bRoughC = makeCanvas(bSize, bSize);
    const brg = bRoughC.getContext('2d');
    brg.drawImage(roughImg, 0, 0, bSize, bSize);
    // Gently modulate real leather roughness into tactile satin-matte calfskin (~0.58–0.84)
    const brImg = brg.getImageData(0, 0, bSize, bSize);
    for (let i = 0; i < brImg.data.length; i += 4) {
      const v = clampByte(142 + (brImg.data[i] / 255) * 78);
      brImg.data[i] = brImg.data[i + 1] = brImg.data[i + 2] = v;
    }
    brg.putImageData(brImg, 0, 0);

    const bNorC = makeCanvas(bSize, bSize);
    bNorC.getContext('2d').drawImage(norImg, 0, 0, bSize, bSize);

    const bindingMap = makeTexture(bDiffC, renderer, true);
    const bindingNormal = makeTexture(bNorC, renderer, false);
    const bindingRoughness = makeTexture(bRoughC, renderer, false);
    for (const t of [bindingMap, bindingNormal, bindingRoughness]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(useLowRes ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
    }

    // --- B. Front Cover Master PBR Maps (1536×1836 desktop / 768×918 mobile) ---
    const fw = useLowRes ? 768 : 1536;
    const fh = useLowRes ? 918 : 1836;
    const tileW = Math.round(fw * 0.68); // ~1.5x real-world leather tile across width
    const tileH = tileW;

    const tileImageToCanvas = (img) => {
      const tc = makeCanvas(fw, fh);
      const tg = tc.getContext('2d');
      const scaledTile = makeCanvas(tileW, tileH);
      scaledTile.getContext('2d').drawImage(img, 0, 0, tileW, tileH);
      const pat = tg.createPattern(scaledTile, 'repeat');
      tg.fillStyle = pat;
      tg.fillRect(0, 0, fw, fh);
      return tc;
    };

    const frontDiffC = tileImageToCanvas(bDiffC);
    const frontNorC = tileImageToCanvas(norImg);
    const frontRoughC = tileImageToCanvas(bRoughC);

    const fdg = frontDiffC.getContext('2d');
    const frg = frontRoughC.getContext('2d');

    // Subtle organic dye variation across the hide (real hand-dyed aniline leather)
    for (let i = 0; i < 18; i++) {
      const cx = r() * fw;
      const cy = r() * fh;
      const rad = fw * (0.18 + r() * 0.30);
      const warm = r() > 0.45;
      const patch = fdg.createRadialGradient(cx, cy, 0, cx, cy, rad);
      patch.addColorStop(0, warm ? 'rgba(164, 78, 52, 0.11)' : 'rgba(28, 10, 6, 0.14)');
      patch.addColorStop(1, 'rgba(0, 0, 0, 0)');
      fdg.fillStyle = patch;
      fdg.fillRect(0, 0, fw, fh);
    }

    // Pressed French spine hinge groove on the left side (`x ≈ 6.2%` of width)
    const hingeX = fw * 0.062;
    const hingeGrad = fdg.createLinearGradient(0, 0, fw * 0.125, 0);
    hingeGrad.addColorStop(0, 'rgba(18, 6, 4, 0.46)');
    hingeGrad.addColorStop(0.36, 'rgba(18, 6, 4, 0.16)');
    hingeGrad.addColorStop(0.49, 'rgba(12, 4, 2, 0.44)'); // deep crease trough
    hingeGrad.addColorStop(0.58, 'rgba(196, 128, 96, 0.10)'); // subtle raised leather shoulder
    hingeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fdg.fillStyle = hingeGrad;
    fdg.fillRect(0, 0, fw * 0.13, fh);

    // Realistic edge & corner wear / burnished darkening (handling patina)
    const edgeVig = fdg.createRadialGradient(fw * 0.52, fh * 0.48, fw * 0.30, fw * 0.52, fh * 0.50, fw * 0.86);
    edgeVig.addColorStop(0, 'rgba(255, 226, 198, 0.04)');
    edgeVig.addColorStop(0.68, 'rgba(26, 9, 6, 0.09)');
    edgeVig.addColorStop(1, 'rgba(16, 5, 3, 0.48)');
    fdg.fillStyle = edgeVig;
    fdg.fillRect(0, 0, fw, fh);

    // Extra subtle corner burnishing & darker rubbed wear on the 4 outer corners
    const wearCorners = [
      [0, 0, fw * 0.24],
      [fw, 0, fw * 0.26],
      [0, fh, fw * 0.24],
      [fw, fh, fw * 0.28]
    ];
    for (const [wx, wy, wr] of wearCorners) {
      const cw = fdg.createRadialGradient(wx, wy, 0, wx, wy, wr);
      cw.addColorStop(0, 'rgba(16, 5, 3, 0.42)');
      cw.addColorStop(0.55, 'rgba(32, 11, 7, 0.16)');
      cw.addColorStop(1, 'rgba(0, 0, 0, 0)');
      fdg.fillStyle = cw;
      fdg.fillRect(0, 0, fw, fh);

      // Rubbed leather corners become slightly smoother (lower roughness ~0.52)
      const rw = frg.createRadialGradient(wx, wy, 0, wx, wy, wr * 0.85);
      rw.addColorStop(0, 'rgba(128, 128, 128, 0.45)');
      rw.addColorStop(1, 'rgba(128, 128, 128, 0)');
      frg.fillStyle = rw;
      frg.fillRect(0, 0, fw, fh);
    }

    // Perimeter edge darkening matching bevel wrap
    fdg.strokeStyle = 'rgba(16, 5, 3, 0.44)';
    fdg.lineWidth = fw * 0.022;
    fdg.strokeRect(0, 0, fw, fh);

    // --- C. Foil Artwork Mask, Deboss Heightfield & Uneven Metallic Gold Foil Maps ---
    const foilMaskC = drawCoverFoilArtwork(fw, fh);

    // Blurred deboss heightfield (recessed wherever foil is stamped + spine hinge crease!)
    const debossBlurC = makeCanvas(fw, fh);
    const dbg = debossBlurC.getContext('2d');
    dbg.fillStyle = '#000000';
    dbg.fillRect(0, 0, fw, fh);
    dbg.save();
    dbg.filter = `blur(${useLowRes ? 1.5 : 2.6}px)`;
    dbg.drawImage(foilMaskC, 0, 0);
    // Add pressed French spine hinge groove into the deboss heightfield!
    const grooveW = fw * 0.012;
    const gGrad = dbg.createLinearGradient(hingeX - grooveW, 0, hingeX + grooveW, 0);
    gGrad.addColorStop(0, 'rgba(255,255,255,0)');
    gGrad.addColorStop(0.5, 'rgba(220,220,220,0.85)');
    gGrad.addColorStop(1, 'rgba(255,255,255,0)');
    dbg.fillStyle = gGrad;
    dbg.fillRect(hingeX - grooveW, 0, grooveW * 2, fh);
    dbg.restore();

    // Subtle multi-frequency uneven satin metallic gold foil micro-roughness (0.20–0.38)
    // Catches both the warm table lamp and living-room HDRI unevenly across every letterform
    const foilVarC = makeCanvas(fw, fh);
    const fvg = foilVarC.getContext('2d');
    fvg.fillStyle = 'rgb(74, 74, 74)'; // ~0.29 mean satin gold roughness
    fvg.fillRect(0, 0, fw, fh);
    for (let i = 0; i < (useLowRes ? 220 : 520); i++) {
      const fx = r() * fw;
      const fy = r() * fh;
      const frad = 12 + r() * (useLowRes ? 42 : 76);
      const rv = clampByte(50 + r() * 52); // range ~0.20 to ~0.40 uneven foil shimmer!
      const fg2 = fvg.createRadialGradient(fx, fy, 0, fx, fy, frad);
      fg2.addColorStop(0, `rgba(${rv}, ${rv}, ${rv}, 0.58)`);
      fg2.addColorStop(1, `rgba(${rv}, ${rv}, ${rv}, 0)`);
      fvg.fillStyle = fg2;
      fvg.fillRect(fx - frad, fy - frad, frad * 2, frad * 2);
    }

    // Read pixel arrays once to composite color, debossed normal, roughness, and metalness cleanly
    const diffData = fdg.getImageData(0, 0, fw, fh);
    const norData = frontNorC.getContext('2d').getImageData(0, 0, fw, fh);
    const roughData = frg.getImageData(0, 0, fw, fh);
    const maskData = foilMaskC.getContext('2d').getImageData(0, 0, fw, fh).data;
    const debData = dbg.getImageData(0, 0, fw, fh).data;
    const fVarData = fvg.getImageData(0, 0, fw, fh).data;

    const metalC = makeCanvas(fw, fh);
    const metalG = metalC.getContext('2d');
    const metalImg = metalG.createImageData(fw, fh);

    const dd = diffData.data;
    const nd = norData.data;
    const rd = roughData.data;
    const md = metalImg.data;

    const debossStrength = useLowRes ? 1.85 : 2.25;

    for (let y = 0; y < fh; y++) {
      const yUp = Math.max(0, y - 1);
      const yDn = Math.min(fh - 1, y + 1);
      for (let x = 0; x < fw; x++) {
        const idx = (y * fw + x) * 4;
        const foilA = maskData[idx + 3] / 255;
        const debVal = debData[idx] / 255;

        // 1. Debossed tangent-space normal (height = 1 - debVal, OpenGL +R right, +G up)
        const xL = Math.max(0, x - 1);
        const xR = Math.min(fw - 1, x + 1);
        const hL = 1 - debData[(y * fw + xL) * 4] / 255;
        const hR = 1 - debData[(y * fw + xR) * 4] / 255;
        const hU = 1 - debData[(yUp * fw + x) * 4] / 255;
        const hD = 1 - debData[(yDn * fw + x) * 4] / 255;

        const debDx = (hL - hR) * debossStrength;
        const debDy = (hD - hU) * debossStrength; // OpenGL +G = up

        // Real leather grain normal, softened inside the hot-stamped gold foil so light catches smoothly
        const leatherGain = 1 - foilA * 0.72;
        let nx = ((nd[idx] / 255) * 2 - 1) * leatherGain + debDx;
        let ny = ((nd[idx + 1] / 255) * 2 - 1) * leatherGain + debDy;
        let nz = Math.max(0.18, (nd[idx + 2] / 255) * 2 - 1);
        const nLen = Math.hypot(nx, ny, nz);
        nd[idx] = clampByte(((nx / nLen) * 0.5 + 0.5) * 255);
        nd[idx + 1] = clampByte(((ny / nLen) * 0.5 + 0.5) * 255);
        nd[idx + 2] = clampByte(((nz / nLen) * 0.5 + 0.5) * 255);

        // 2. Subtle ambient occlusion darkening in the pressed deboss shoulder around the foil
        if (debVal > 0.04 && foilA < 0.95) {
          const ao = 1 - debVal * (1 - foilA) * 0.36;
          dd[idx] = clampByte(dd[idx] * ao);
          dd[idx + 1] = clampByte(dd[idx + 1] * ao);
          dd[idx + 2] = clampByte(dd[idx + 2] * ao);
        }

        // 3. True metallic gold foil albedo, uneven low roughness, and metalness = 1
        if (foilA > 0.01) {
          const fv = fVarData[idx]; // 50..102 (~0.20..0.40 uneven satin metallic roughness)
          // Warm champagne-antique 22k gold reflectance modulated subtly across the foil
          const shade = 0.95 + ((fv - 50) / 52) * 0.10;
          const gR = clampByte(245 * shade);
          const gG = clampByte(211 * shade);
          const gB = clampByte(138 * shade);

          dd[idx] = clampByte(dd[idx] * (1 - foilA) + gR * foilA);
          dd[idx + 1] = clampByte(dd[idx + 1] * (1 - foilA) + gG * foilA);
          dd[idx + 2] = clampByte(dd[idx + 2] * (1 - foilA) + gB * foilA);

          // Blend leather roughness -> uneven metallic foil roughness
          const rNew = clampByte(rd[idx] * (1 - foilA) + fv * foilA);
          rd[idx] = rd[idx + 1] = rd[idx + 2] = rNew;

          const mVal = clampByte(foilA * 255);
          md[idx] = md[idx + 1] = md[idx + 2] = mVal;
          md[idx + 3] = 255;
        } else {
          md[idx] = md[idx + 1] = md[idx + 2] = 0;
          md[idx + 3] = 255;
        }
      }
    }

    fdg.putImageData(diffData, 0, 0);
    frontNorC.getContext('2d').putImageData(norData, 0, 0);
    frg.putImageData(roughData, 0, 0);
    metalG.putImageData(metalImg, 0, 0);

    const frontMap = makeTexture(frontDiffC, renderer, true);
    const frontNormal = makeTexture(frontNorC, renderer, false);
    const frontRoughness = makeTexture(frontRoughC, renderer, false);
    const frontMetalness = makeTexture(metalC, renderer, false);

    const aniso = Math.min(useLowRes ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
    for (const t of [frontMap, frontNormal, frontRoughness, frontMetalness]) {
      t.anisotropy = aniso;
    }

    return {
      isRealPBR: true,
      bindingMap,
      bindingNormal,
      bindingRoughness,
      frontMap,
      frontNormal,
      frontRoughness,
      frontMetalness
    };
  } catch (err) {
    console.warn('Real leather PBR unavailable, falling back to procedural coverCloth:', err);
    const fallback = coverCloth(renderer);
    return {
      isRealPBR: false,
      bindingMap: fallback.clothMap,
      bindingNormal: fallback.clothNormal,
      bindingRoughness: null,
      frontMap: fallback.frontMap,
      frontNormal: fallback.clothNormal,
      frontRoughness: null,
      frontMetalness: null
    };
  }
}

/**
 * Loads the real Poly Haven CC0 interior photo (`wooden_lounge_bg.jpg`), crops specifically
 * to the cozy warm wood wall + standing lamp + brown lounge sofa region, applies optical
 * shallow-DoF blur and warm evening colour grading so it harmonizes seamlessly with the HDRI.
 */
export async function loadBlurredInteriorRoom(renderer, useLowRes = false) {
  const roomPath = ASSETS.room;
  if (!roomPath) return room(renderer);
  try {
    const im = await loadImage(roomPath);
    const w = useLowRes ? 1024 : 1920;
    const h = useLowRes ? 576 : 1080;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');

    // Crop the left-to-center cozy warm lamp + framed wood wall + warm sunlit window + sofa area
    const sx = im.width * 0.04;
    const sy = im.height * 0.22;
    const sw = im.width * 0.56;
    const sh = im.height * 0.52;

    // Optical shallow-DoF bokeh blur (soft enough to keep focus on the album, crisp enough to
    // read the real warm lamp, wall frames, wood panels, and out-of-focus lounge furniture!)
    const pad = useLowRes ? 22 : 36;
    g.save();
    g.filter = `blur(${useLowRes ? 7 : 11}px) saturate(1.10) brightness(1.04) contrast(1.04)`;
    g.drawImage(im, sx, sy, sw, sh, -pad, -pad, w + pad * 2, h + pad * 2);
    g.restore();

    // Gentle warm evening lamp ambience glaze (keeps real interior detail clearly legible)
    g.globalCompositeOperation = 'multiply';
    const glaze = g.createLinearGradient(0, 0, w, h);
    glaze.addColorStop(0, '#faebd4');
    glaze.addColorStop(0.55, '#e8cfa9');
    glaze.addColorStop(1, '#c4a07a');
    g.fillStyle = glaze;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';

    // Subtle warm lamp glow lift from upper-left matching the standing lamp & 3D key light
    const lampLift = g.createRadialGradient(w * 0.24, h * 0.34, 24, w * 0.24, h * 0.34, w * 0.45);
    lampLift.addColorStop(0, 'rgba(255, 228, 174, 0.24)');
    lampLift.addColorStop(0.45, 'rgba(235, 182, 114, 0.09)');
    lampLift.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = lampLift;
    g.fillRect(0, 0, w, h);

    // Soft optical vignette so the album reads as the illuminated centerpiece
    const vig = g.createRadialGradient(w * 0.48, h * 0.46, w * 0.26, w * 0.50, h * 0.50, w * 0.78);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(18, 10, 5, 0.38)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    const tex = makeTexture(c, renderer, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  } catch (err) {
    console.warn('Real interior room photo unavailable, using procedural room:', err);
    return room(renderer);
  }
}

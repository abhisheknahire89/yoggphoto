/**
 * Yog Photography — The Book of Life (Deferred 3D Pop-Up Album Module)
 *
 * Dynamically imported after initial paint so the business site & hero poster render
 * immediately on mobile networks. Adapts DPR, shadow resolution, geometry segmentation,
 * and DoF automatically for mobile and low-power devices (`liteMode`).
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { gsap } from 'gsap';
import { SETTINGS as S, ASSETS, SPREADS } from './config.js';
import { ensureExtendedAlbumConfig } from './chapters.js';
import { createBook } from './book.js';
import { loadHdriEnvironment } from './textures.js';
import { clamp, transitionDuration } from './math.js';
import { trackEvent } from './analytics.js';
import { getAudioController } from './audio.js';

ensureExtendedAlbumConfig();

/**
 * Light-touch photographic film grain & subtle warm optical vignette shader (NO bloom).
 * Runs after OutputPass (sRGB) on desktop only.
 */
const FilmGrainVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.022 },
    uVignette: { value: 0.22 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 col = texture2D(tDiffuse, vUv);

      // Subtle warm optical lens vignette (darkens outer corners softly without muddying center)
      vec2 centered = (vUv - 0.5) * vec2(1.22, 1.0);
      float dist = dot(centered, centered);
      float vig = clamp(1.0 - dist * uVignette * 2.1, 0.58, 1.0);
      col.rgb *= vig;

      // Fine organic 35mm film grain (stronger in midtones, gentle in deep shadows & highlights)
      float n = hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5;
      float luma = dot(col.rgb, vec3(0.299, 0.587, 0.114));
      float midMask = 1.0 - abs(luma - 0.45) * 0.85;
      col.rgb += n * uGrain * max(0.35, midMask);

      gl_FragColor = col;
    }
  `
};

export async function mountAlbum({ liteMode = false, siteOpenedAt = 0 } = {}) {
  ensureExtendedAlbumConfig();
  document.documentElement.style.overflowX = 'clip';
  document.body.style.overflowX = 'clip';
  let autoOpenTimer = null;
  const clearAutoOpenTimer = () => {
    if (autoOpenTimer !== null) {
      clearTimeout(autoOpenTimer);
      autoOpenTimer = null;
    }
  };

  const $ = (id) => document.getElementById(id);
  const heroSection = $('heroSection');
  const stage = $('stage');
  const canvasHost = $('canvas');
  const poster = $('heroPoster');
  const mobileQuery = matchMedia('(max-width: 700px)');

  let isMobile = mobileQuery.matches || stage.clientWidth <= 700;
  const reduceMotion = false;
  let stageInView = true;

  // 1. WebGL Renderer Setup (Adaptive Mobile / Lite Tiering)
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !liteMode,
      alpha: false,
      powerPreference: liteMode ? 'default' : 'high-performance'
    });
  } catch (err) {
    $('failure').hidden = false;
    $('intro').hidden = true;
    throw err;
  }

  const targetDpr = () =>
    Math.min(devicePixelRatio || 1, liteMode ? 1.0 : isMobile ? S.mobileDpr : S.maxDpr);

  renderer.setPixelRatio(targetDpr());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = liteMode ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const canvas = renderer.domElement;
  canvasHost.append(canvas);

  // 2. Scene, Camera & Physically Calibrated Warm Interior Lighting (HDRI + Table Lamp Key)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#22160e');
  scene.fog = new THREE.FogExp2('#24170f', 0.011);

  const camera = new THREE.PerspectiveCamera(isMobile ? 40 : 33, 1, 0.1, 80);
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  // Subtle base room ambient bounce; primary ambient & specular reflections come from the Poly Haven HDRI
  const hemiLight = new THREE.HemisphereLight('#f2dfc2', '#3d281a', 0.44);
  scene.add(hemiLight);

  // Primary warm table-lamp key light from upper-left with soft high-res shadows
  const keyLight = new THREE.DirectionalLight('#ffd8a0', 2.85);
  keyLight.position.set(-5.0, 6.4, 3.6);
  keyLight.castShadow = true;
  const shadowRes = liteMode ? 512 : isMobile ? S.mobileShadowSize : S.shadowSize;
  keyLight.shadow.mapSize.set(shadowRes, shadowRes);
  Object.assign(keyLight.shadow.camera, {
    left: -5.2,
    right: 5.2,
    top: 4.5,
    bottom: -4.5,
    near: 1.5,
    far: 18
  });
  keyLight.shadow.bias = -0.00016;
  keyLight.shadow.normalBias = 0.014;
  keyLight.shadow.radius = liteMode ? 1.5 : isMobile ? 2.5 : 4.2;
  scene.add(keyLight, keyLight.target);

  // Warm upper-left table lamp point pool (physically accurate inverse-square decay = 2.0)
  const lampLight = new THREE.PointLight('#ffc87a', 14.0, 16, 2.0);
  lampLight.position.set(-4.4, 3.3, -1.6);
  scene.add(lampLight);

  // Soft warm page-bounce fill so open pop-up figures stay luminous without flattening cover shadows
  const pageBounceLight = new THREE.PointLight('#ffeed2', 3.2, 7.5, 2.0);
  pageBounceLight.position.set(0.4, 1.35, 2.5);
  scene.add(pageBounceLight);

  // 3. Load Poly Haven CC0 Interior HDRI & Build 3D Album in parallel
  let book;
  let envRT;
  try {
    [envRT, book] = await Promise.all([
      loadHdriEnvironment(renderer),
      createBook(scene, renderer, isMobile, liteMode)
    ]);
    scene.environment = envRT.texture;
    scene.environmentIntensity = isMobile ? 0.85 : 1.05;
    // Align the warm windows & standing lamp of wooden_lounge_1k.hdr so the metallic gold foil
    // catches natural directional warm specular highlights across the cover title (zero bloom!)
    if (scene.environmentRotation) {
      scene.environmentRotation.set(0.28, 1.15, 0);
    }
  } catch (err) {
    $('failure').hidden = false;
    $('failure').querySelector('p').textContent =
      'Unable to initialise the 3D album. You can still browse our stories and enquire below.';
    throw err;
  }

  // 3b. Desktop-Only Light-Touch Post-Processing (GTAO + Shallow DoF + Subtle Film Grain & Vignette; ZERO bloom)
  // Completely disabled on phones (`isMobile`), `liteMode`, and reduced-motion for fast mobile FPS.
  let composer = null;
  let gtaoPass = null;
  let bokehPass = null;
  let filmPass = null;
  if (!isMobile && !liteMode && (S.ambientOcclusion || S.depthOfField || S.filmGrain)) {
    const initW = Math.max(1, stage.clientWidth);
    const initH = Math.max(1, stage.clientHeight);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    if (S.ambientOcclusion) {
      gtaoPass = new GTAOPass(scene, camera, initW, initH);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = 0.68;
      gtaoPass.updateGtaoMaterial({
        radius: 0.34,
        distanceExponent: 1.8,
        thickness: 0.9,
        scale: 1.0,
        samples: 16
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 6,
        radiusExponent: 2,
        rings: 2,
        samples: 12
      });
      // Exclude transparent contact-shadow quads & alpha-cutout planes from GTAO depth/normal pass
      // so they never produce rectangular dark ghost boxes in ambient occlusion
      gtaoPass.overrideVisibility = function () {
        const cache = this._visibilityCache;
        this.scene.traverse((obj) => {
          cache.set(obj, obj.visible);
          if (obj.isPoints || obj.isLine) {
            obj.visible = false;
          } else if (obj.isMesh && obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            if (mats.some((m) => m.transparent || m.alphaTest > 0)) {
              obj.visible = false;
            }
          }
        });
      };
      composer.addPass(gtaoPass);
    }

    if (S.depthOfField) {
      bokehPass = new BokehPass(scene, camera, {
        focus: 7.5,
        aperture: 0.00032,
        maxblur: 0.0064
      });
      composer.addPass(bokehPass);
    }

    composer.addPass(new OutputPass());

    if (S.filmGrain) {
      filmPass = new ShaderPass(FilmGrainVignetteShader);
      composer.addPass(filmPass);
    }
  }

  // 4. Cinematic Camera System (~22° above table)
  const camState = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
  let cameraTween = null;

  function cameraPose(view) {
    const aspect = camera.aspect || 1.6;
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;

    if (view === 'closed') {
      const targetFill = aspect < 0.85 ? 0.64 : 0.50;
      const reqDist = Math.max(6.2, (4.18 / (2 * tanHalfH)) / targetFill);
      const shiftRight = aspect < 0.85 ? 1.86 : 1.14;
      return {
        x: shiftRight + reqDist * 0.14,
        y: reqDist * 0.43,
        z: reqDist * 0.84,
        tx: shiftRight,
        ty: 0.22,
        tz: 0.04
      };
    }

    const targetFill = aspect < 0.85 ? 0.90 : aspect < 1.25 ? 0.86 : 0.84;
    const reqDistW = (7.68 / (2 * tanHalfH)) / targetFill;
    const reqDistH = (3.85 / (2 * tanHalfV)) / 0.86;
    const dist = Math.max(8.45, reqDistW, reqDistH);

    const elevAngle = aspect < 0.85 ? THREE.MathUtils.degToRad(24.5) : THREE.MathUtils.degToRad(22.0);
    const horiz = dist * Math.cos(elevAngle);
    const yaw = aspect < 0.85 ? 0.05 : 0.11;
    return {
      x: horiz * Math.sin(yaw),
      y: 0.36 + dist * Math.sin(elevAngle),
      z: horiz * Math.cos(yaw),
      tx: 0.0,
      ty: aspect < 0.85 ? 0.88 : 1.00,
      tz: -0.02
    };
  }

  function goCamera(pose, duration = 0.95, ease = 'power2.inOut') {
    cameraTween?.kill();
    if (reduceMotion || duration <= 0) {
      Object.assign(camState, pose);
      return;
    }
    cameraTween = gsap.to(camState, {
      ...pose,
      duration,
      ease,
      overwrite: true
    });
  }

  // 5. State, Autoplay & Scoped Hero Scroll Control ([A] ScrollTrigger scrub & [B] Snap)
  let mode = 'closed';
  let openBlend = 0; // 0 = closed cover, smoothly 0..1 during opening, 1 = open spreads
  let spreadIndex = 0;
  let displaySpreadIndex = 0;
  let userPlaying = true;
  let pointerHover = false;
  let activePhoto = null;
  let activeDrag = null;
  let transitionTween = null;
  let openingTween = null;
  let autoTimer = null;
  let resumeAt = 0;
  let lastSpreadSettledAt = 0;
  let hoverTarget = null;
  let hoverTween = null;
  let peekSide = null;
  const peekState = { amount: 0 };
  let peekTween = null;
  let firstFramePainted = false;

  const getPageIntervalMs = () => clamp(S.pageInterval ?? S.autoInterval ?? 1.5, 0.5, 15) * 1000;
  const audio = getAudioController();
  audio.bindHeaderButton();
  const clock = new THREE.Clock();

  if (heroSection) {
    heroSection.style.height = '';
  }

  function stopAutoFromScroll() {
    clearAutoTimer();
  }

  function setCornerPeek(side) {
    if (reduceMotion || mode !== 'open') side = null;
    if (peekSide === side) return;
    const oldSide = peekSide;
    peekSide = side;
    peekTween?.kill();
    if (side) {
      peekTween = gsap.to(peekState, {
        amount: 1,
        duration: 0.24,
        ease: 'power2.out',
        onUpdate: () => {
          if (mode === 'open') book.cornerPeek(spreadIndex, side, peekState.amount);
        }
      });
    } else {
      const closeSide = oldSide || (spreadIndex < SPREADS.length - 1 ? 'right' : 'left');
      peekTween = gsap.to(peekState, {
        amount: 0,
        duration: 0.22,
        ease: 'power2.out',
        onUpdate: () => {
          if (mode === 'open') book.cornerPeek(spreadIndex, closeSide, peekState.amount);
        },
        onComplete: () => {
          if (mode === 'open') book.cornerPeek(spreadIndex, closeSide, 0);
        }
      });
    }
  }

  function playAudio(key) {
    audio.triggerPageTurnFoley(key);
  }

  let currentHeadlineHtml = '';
  let headlineSwapTimer = null;

  function syncHeroHeadline(nextHtml, immediate = false) {
    const h1 = $('heroHeadline') || document.querySelector('#intro h1');
    if (!h1 || !nextHtml || nextHtml === currentHeadlineHtml) return;
    currentHeadlineHtml = nextHtml;
    if (headlineSwapTimer) {
      clearTimeout(headlineSwapTimer);
      headlineSwapTimer = null;
    }
    if (immediate) {
      h1.innerHTML = nextHtml;
      h1.classList.remove('is-swapping');
      return;
    }
    h1.classList.add('is-swapping');
    headlineSwapTimer = setTimeout(() => {
      headlineSwapTimer = null;
      h1.innerHTML = nextHtml;
      h1.classList.remove('is-swapping');
    }, 150);
  }

  function updateUI(immediateHeadline = false) {
    const isOpen = mode !== 'closed' && mode !== 'opening';
    const activeIdx = mode === 'turning' ? displaySpreadIndex : spreadIndex;
    const isLast = spreadIndex === SPREADS.length - 1;
    const spread = SPREADS[activeIdx] || SPREADS[spreadIndex];
    const introEl = $('intro');

    // Keep #intro in the exact same left-side hero position as when the website loads across all pages
    if (introEl) {
      introEl.hidden = false;
      introEl.classList.remove('is-caption');
    }

    const closedLine = S.closedHeroLine || 'Every celebration, <br class="hero-br" /><em>a living chapter.</em>';
    const targetHeadline = mode === 'closed' ? closedLine : spread.heroLine || spread.title;
    syncHeroHeadline(targetHeadline, immediateHeadline || mode === 'closed');

    $('bottomBar').hidden = !isOpen;

    // At the last spread, stop auto-turning and show "Watch again" + "Explore our work"
    const showEndActions = mode === 'open' && isLast;
    const againBtn = $('again');
    if (againBtn) againBtn.hidden = !showEndActions;
    const exploreBtn = $('exploreWork');
    if (exploreBtn) exploreBtn.hidden = !showEndActions;

    $('folio').textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(SPREADS.length).padStart(2, '0')}`;
    $('chapterTitle').textContent = spread.title;
    $('chapterSub').textContent = spread.subtitle;
  }

  function clearAutoTimer() {
    if (autoTimer !== null) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function scheduleAuto() {
    clearAutoTimer();
    if (
      !userPlaying ||
      reduceMotion ||
      pointerHover ||
      activePhoto ||
      activeDrag ||
      mode !== 'open' ||
      spreadIndex >= SPREADS.length - 1 ||
      document.hidden ||
      !stageInView
    ) {
      return;
    }
    const now = performance.now();
    const intervalMs = getPageIntervalMs();
    const due = Math.max(lastSpreadSettledAt + intervalMs, resumeAt, now + 60);
    autoTimer = setTimeout(() => {
      autoTimer = null;
      if (
        userPlaying &&
        !reduceMotion &&
        !pointerHover &&
        !activePhoto &&
        !activeDrag &&
        mode === 'open' &&
        spreadIndex < SPREADS.length - 1 &&
        !document.hidden &&
        stageInView
      ) {
        turnTo(spreadIndex + 1, 0, 0, { isAuto: true, forceDir: 1 });
      }
    }, due - now);
  }

  function markInteractionEnd() {
    resumeAt = performance.now() + S.resumeDelay * 1000;
    scheduleAuto();
  }

  // 6. Hover Lift & Contact Shadow Elevation
  function setHoverMesh(hitMesh) {
    const targetObj = hitMesh?.userData?.target || null;
    if (hoverTarget === hitMesh) return;

    const prev = hoverTarget;
    hoverTarget = hitMesh;
    hoverTween?.kill();

    if (prev) {
      const prevTarget = prev.userData.target;
      const prevShadow = prev.userData.shadow;
      gsap.killTweensOf(prevTarget.userData);
      gsap.killTweensOf(prevTarget.position);
      if (prev.userData.kind === 'photo') {
        gsap.to(prevTarget.position, {
          y: prev.userData.photoBase,
          duration: reduceMotion ? 0 : 0.22,
          ease: 'power2.out'
        });
        if (prevShadow) {
          gsap.to(prevShadow.scale, { x: 1, y: 1, duration: reduceMotion ? 0 : 0.22 });
          gsap.to(prevShadow.material, { opacity: 0.40, duration: reduceMotion ? 0 : 0.22 });
        }
      } else {
        gsap.to(prevTarget.userData, {
          hover: 0,
          duration: reduceMotion ? 0 : 0.22,
          ease: 'power2.out'
        });
      }
    }

    const pill = $('hoverPill');
    if (hitMesh && targetObj) {
      if (hitMesh.userData.kind === 'photo') {
        hoverTween = gsap.to(targetObj.position, {
          y: hitMesh.userData.photoBase + 0.085,
          duration: reduceMotion ? 0 : 0.24,
          ease: 'power2.out'
        });
        const sh = hitMesh.userData.shadow;
        if (sh) {
          gsap.to(sh.scale, { x: 1.07, y: 1.07, duration: reduceMotion ? 0 : 0.24 });
          gsap.to(sh.material, { opacity: 0.56, duration: reduceMotion ? 0 : 0.24 });
        }
      } else {
        targetObj.userData.hover ??= 0;
        hoverTween = gsap.to(targetObj.userData, {
          hover: 1,
          duration: reduceMotion ? 0 : 0.24,
          ease: 'power2.out'
        });
      }
      pill.textContent = `${hitMesh.userData.label}  ·  Click to inspect`;
      pill.hidden = false;
    } else {
      pill.hidden = true;
    }
  }

  // 7. Album Opening & Spread Transitions
  function openAlbum() {
    clearAutoOpenTimer();
    if (mode !== 'closed') return;
    mode = 'opening';
    displaySpreadIndex = 0;
    updateUI();
    playAudio('rustle');
    playAudio('fold');
    trackEvent('album_open', { liteMode, isMobile });

    const openPose = cameraPose('open');
    goCamera(openPose, S.openingDuration, 'sine.inOut');

    const state = { v: 0 };
    openingTween?.kill();
    openingTween = gsap.to(state, {
      v: 1,
      duration: S.openingDuration,
      ease: 'none',
      onUpdate: () => {
        openBlend = state.v;
        book.opening(state.v);
      },
      onComplete: () => {
        canvas.style.opacity = '1';
        openBlend = 1;
        book.overview(0);
        mode = 'open';
        displaySpreadIndex = 0;
        lastSpreadSettledAt = performance.now();
        updateUI();
        $('live').textContent = 'Chapter 01: The Wedding spread opened.';
        scheduleAuto();
      }
    });
  }

  function finishTurn(targetIdx) {
    spreadIndex = targetIdx;
    displaySpreadIndex = targetIdx;
    book.overview(spreadIndex);
    mode = 'open';
    lastSpreadSettledAt = performance.now();
    canvas.style.opacity = '1';
    updateUI();
    $('live').textContent = `${SPREADS[spreadIndex].title} spread`;
    scheduleAuto();
  }

  function turnTo(targetIdx, fromSeconds = 0, cornerBias = 0, { isAuto = false, forceDir = 0 } = {}) {
    if (
      targetIdx < 0 ||
      targetIdx >= SPREADS.length ||
      targetIdx === spreadIndex ||
      !['open', 'drag'].includes(mode)
    ) {
      return;
    }

    clearAutoTimer();
    setHoverMesh(null);
    mode = 'turning';
    displaySpreadIndex = targetIdx;
    updateUI();
    playAudio('rustle');
    playAudio('fold');

    transitionTween?.kill();
    const totalSec = transitionDuration(S.curlDuration, S.unfoldDuration);

    const p = { s: fromSeconds, bias: cornerBias };
    transitionTween = gsap.to(p, {
      s: totalSec,
      bias: 0,
      duration: Math.max(0.08, totalSec - fromSeconds),
      ease: 'none',
      onUpdate: () => book.transition(spreadIndex, targetIdx, p.s, p.bias, forceDir),
      onComplete: () => finishTurn(targetIdx, isAuto)
    });
  }

  function viewAgain() {
    if (mode !== 'open' || spreadIndex === 0) return;
    userPlaying = true;
    resumeAt = 0;
    turnTo(0, 0, 0, { forceDir: -1 });
  }

  // 8. Raycasting, Corner Drag & Touch Swipe Interactions
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  function pickInteractive(event) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNDC, camera);
    const visibleHits = book.hits.filter((mesh) => {
      let cur = mesh;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });
    return raycaster.intersectObjects(visibleHits, false)[0]?.object || null;
  }

  function projectedCornerDistance(event, worldX) {
    const rect = canvas.getBoundingClientRect();
    const v = new THREE.Vector3(worldX, S.coverThickness + S.stackThickness, S.pageDepth / 2).project(camera);
    const sx = rect.left + ((v.x + 1) * rect.width) / 2;
    const sy = rect.top + ((1 - v.y) * rect.height) / 2;
    return Math.hypot(event.clientX - sx, event.clientY - sy);
  }

  function detectCornerSide(event) {
    const rect = canvas.getBoundingClientRect();
    const radius = Math.max(72, rect.width * 0.10);
    if (spreadIndex < SPREADS.length - 1 && projectedCornerDistance(event, S.pageWidth) < radius) {
      return 'right';
    }
    if (spreadIndex > 0 && projectedCornerDistance(event, -S.pageWidth) < radius) {
      return 'left';
    }
    return null;
  }

  function inspectPhoto(hitMesh) {
    clearAutoTimer();
    setHoverMesh(null);
    activePhoto = hitMesh;
    mode = 'photo';
    updateUI();
    trackEvent('photo_inspect', { label: hitMesh.userData.label, kind: hitMesh.userData.kind });

    const worldPos = hitMesh.getWorldPosition(new THREE.Vector3());
    const viewDir = camPos.clone().sub(camTarget).normalize();
    const closeupDist = isMobile ? 5.2 : 3.7;
    goCamera(
      {
        x: worldPos.x + viewDir.x * closeupDist,
        y: Math.max(1.3, worldPos.y + viewDir.y * closeupDist),
        z: worldPos.z + viewDir.z * closeupDist,
        tx: worldPos.x,
        ty: worldPos.y,
        tz: worldPos.z
      },
      0.78,
      'power2.out'
    );

    $('photoImage').src = hitMesh.userData.url;
    $('photoImage').alt = hitMesh.userData.label;
    $('photoTitle').textContent = hitMesh.userData.label;
    $('photoCaption').textContent = hitMesh.userData.caption;
    $('photoPanel').hidden = false;
    $('closePhoto').focus();
  }

  function closePhotoPanel() {
    if (!activePhoto) return;
    activePhoto = null;
    mode = 'open';
    $('photoPanel').hidden = true;
    goCamera(cameraPose('open'), 0.72, 'power2.inOut');
    updateUI();
    markInteractionEnd();
  }

  canvas.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      pointerHover = true;
      clearAutoTimer();
    }
  });

  canvas.addEventListener('pointerleave', () => {
    pointerHover = false;
    setHoverMesh(null);
    setCornerPeek(null);
    if (!activeDrag && !activePhoto) {
      markInteractionEnd();
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    clearAutoTimer();

    if (mode === 'closed') {
      openAlbum();
      return;
    }
    if (mode === 'photo') {
      closePhotoPanel();
      return;
    }
    if (mode !== 'open') return;

    const hit = pickInteractive(e);
    const cornerSide = detectCornerSide(e);

    if (!reduceMotion && cornerSide && !hit) {
      peekTween?.kill();
      peekSide = null;
      peekState.amount = 0;
      const dir = cornerSide === 'right' ? 1 : -1;
      const targetIdx = spreadIndex + dir;
      activeDrag = {
        startX: e.clientX,
        startY: e.clientY,
        dir,
        targetIdx,
        progress: 0,
        isCorner: true,
        pointerId: e.pointerId
      };
      mode = 'drag';
      setHoverMesh(null);
      updateUI();
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      return;
    }

    if (!reduceMotion && e.pointerType === 'touch') {
      activeDrag = {
        startX: e.clientX,
        startY: e.clientY,
        dir: 0,
        targetIdx: spreadIndex,
        progress: 0,
        isCorner: false,
        pendingTapHit: hit,
        pointerId: e.pointerId
      };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      return;
    }

    if (hit) {
      inspectPhoto(hit);
      return;
    }
    markInteractionEnd();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activeDrag) {
      const dx = activeDrag.startX - e.clientX;
      const dy = activeDrag.startY - e.clientY;
      if (!activeDrag.isCorner && activeDrag.dir === 0) {
        // Horizontal touch swipe turns pages; vertical swipe lets mobile visitors scroll cleanly down to business sections!
        if (Math.abs(dy) > 20 && Math.abs(dy) > Math.abs(dx) * 1.25) {
          activeDrag = null;
          if (canvas.hasPointerCapture?.(e.pointerId)) {
            try { canvas.releasePointerCapture(e.pointerId); } catch {}
          }
          return;
        }
        if (Math.abs(dx) < 16) return;
        const dir = dx > 0 ? 1 : -1;
        const nextIdx = spreadIndex + dir;
        if (nextIdx < 0 || nextIdx >= SPREADS.length) return;
        activeDrag.dir = dir;
        activeDrag.targetIdx = nextIdx;
        mode = 'drag';
        setHoverMesh(null);
        updateUI();
      }
      const signedDx = activeDrag.dir > 0 ? dx : -dx;
      activeDrag.progress = clamp(signedDx / (canvas.clientWidth * 0.48), 0, 0.86);
      book.transition(
        spreadIndex,
        activeDrag.targetIdx,
        activeDrag.progress * S.curlDuration,
        activeDrag.isCorner ? 1 : 0.45,
        activeDrag.dir
      );
      return;
    }

    if (mode === 'open' && e.pointerType === 'mouse') {
      const hit = pickInteractive(e);
      setHoverMesh(hit);
      const corner = !hit ? detectCornerSide(e) : null;
      setCornerPeek(corner);
      canvas.style.cursor = hit ? 'pointer' : corner ? 'grab' : 'default';
    }
  });

  function finishDrag(e, cancelled = false) {
    if (!activeDrag) return;
    const drag = activeDrag;
    activeDrag = null;
    if (canvas.hasPointerCapture?.(e.pointerId)) {
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
    }

    if (drag.dir === 0) {
      if (!cancelled && drag.pendingTapHit) {
        inspectPhoto(drag.pendingTapHit);
      } else {
        markInteractionEnd();
      }
      return;
    }

    resumeAt = performance.now() + S.resumeDelay * 1000;
    if (!cancelled && drag.progress > 0.22) {
      turnTo(drag.targetIdx, drag.progress * S.curlDuration, drag.isCorner ? 1 : 0.45, { forceDir: drag.dir });
    } else {
      const ret = { s: drag.progress * S.curlDuration, b: drag.isCorner ? 1 : 0.45 };
      mode = 'turning';
      transitionTween?.kill();
      transitionTween = gsap.to(ret, {
        s: 0,
        b: 0,
        duration: 0.32,
        ease: 'power2.out',
        onUpdate: () => book.transition(spreadIndex, drag.targetIdx, ret.s, ret.b, drag.dir),
        onComplete: () => {
          book.overview(spreadIndex);
          displaySpreadIndex = spreadIndex;
          mode = 'open';
          updateUI();
          scheduleAuto();
        }
      });
    }
  }

  canvas.addEventListener('pointerup', (e) => finishDrag(e, false));
  canvas.addEventListener('pointercancel', (e) => finishDrag(e, true));

  // 9. Controls, Keyboard, Visibility & Viewport Observers
  $('again')?.addEventListener('click', viewAgain);
  $('exploreWork')?.addEventListener('click', () => {
    stopAutoFromScroll();
  });
  $('closePhoto').addEventListener('click', closePhotoPanel);

  function scheduleAutoOpenIfEligible() {
    clearAutoOpenTimer();
    if (mode !== 'closed' || !firstFramePainted) return;
    const waitOpen = () => {
      const delayMs = clamp(S.autoOpenDelay ?? 1.5, 0.2, 15) * 1000;
      autoOpenTimer = setTimeout(() => {
        autoOpenTimer = null;
        if (mode === 'closed' && stageInView && !document.hidden) {
          openAlbum();
        }
      }, delayMs);
    };
    if (document.readyState === 'complete') {
      waitOpen();
    } else {
      window.addEventListener('load', waitOpen, { once: true });
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearAutoTimer();
    else markInteractionEnd();
  });

  function updateStageVisibility() {
    if (!heroSection) return;
    const rect = heroSection.getBoundingClientRect();
    const visiblePx = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    const nextInView = visiblePx > Math.min(120, window.innerHeight * 0.15);
    audio.setInAlbumSection(nextInView);
    if (stageInView !== nextInView) {
      stageInView = nextInView;
      if (!stageInView) {
        // Scrolling down past the album stops auto-turning
        stopAutoFromScroll();
      } else {
        markInteractionEnd();
      }
    }
  }

  if ('IntersectionObserver' in window && heroSection) {
    const obs = new IntersectionObserver(() => updateStageVisibility(), {
      threshold: [0, 0.05, 0.15, 0.35, 0.65, 1]
    });
    obs.observe(heroSection);
  }

  window.addEventListener('scroll', () => updateStageVisibility(), { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePhotoPanel();
      return;
    }
    const tag = e.target?.tagName;
    if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowRight' && mode === 'open') {
      resumeAt = performance.now() + S.resumeDelay * 1000;
      turnTo(spreadIndex + 1, 0, 0, { forceDir: 1 });
    }
    if (e.key === 'ArrowLeft' && mode === 'open') {
      resumeAt = performance.now() + S.resumeDelay * 1000;
      turnTo(spreadIndex - 1, 0, 0, { forceDir: -1 });
    }
  });

  // 10. Responsive Resize Handler
  function handleResize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    isMobile = mobileQuery.matches || w <= 700;
    camera.fov = w / h < 0.85 ? 40 : 33;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(targetDpr());
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setPixelRatio(targetDpr());
      composer.setSize(w, h);
    }
    if (mode === 'closed' || mode === 'open') {
      goCamera(cameraPose(mode), 0);
    }
    updateStageVisibility();
  }

  window.addEventListener('resize', handleResize);
  handleResize();
  Object.assign(camState, cameraPose('closed'));
  camera.position.set(camState.x, camState.y, camState.z);
  camera.lookAt(camState.tx, camState.ty, camState.tz);
  book.warmup?.(camera);
  updateUI(true);

  // 11. Main Render Loop (pauses completely when scrolled past hero or tab hidden)
  let lastFrameTime = 0;
  let frameCounter = 0;
  let perfCollector = null;
  const dofFocalTmp = new THREE.Vector3();

  renderer.setAnimationLoop(() => {
    if (document.hidden || (!stageInView && firstFramePainted)) return;
    const now = performance.now();
    const elapsed = clock.getElapsedTime();
    if (reduceMotion && elapsed - lastFrameTime < 0.033) return;
    lastFrameTime = elapsed;

    if (perfCollector) {
      frameCounter++;
      perfCollector.samples.push(now);
    }

    // Keep gentle organic camera breathing continuous across closed -> opening -> open so there is ZERO frame jump!
    const allowDrift = S.idleDrift && !reduceMotion && mode !== 'photo';
    camPos.set(camState.x, camState.y, camState.z);
    camTarget.set(camState.tx, camState.ty, camState.tz);
    camera.position.copy(camPos);

    if (allowDrift) {
      camera.position.x += Math.sin(elapsed * 0.24) * 0.055;
      camera.position.y += Math.sin(elapsed * 0.19) * 0.022;
    }

    camera.lookAt(camTarget);
    if (mode === 'open') {
      book.fold(spreadIndex, 1);
    }

    if (composer && !isMobile && !reduceMotion && !liteMode) {
      if (bokehPass) {
        // Smoothly rack-focus Depth of Field from embossed gold cover title (openBlend=0) to open pop-up center (openBlend=1)
        const b = mode === 'closed' ? 0 : mode === 'opening' ? openBlend : 1;
        if (book.coverTitleFocus) {
          dofFocalTmp.copy(book.coverTitleFocus).lerp(camTarget, b);
        } else {
          dofFocalTmp.copy(camTarget);
        }
        bokehPass.uniforms.focus.value = camera.position.distanceTo(dofFocalTmp);
        bokehPass.uniforms.aperture.value = 0.00032 + (0.00018 - 0.00032) * b;
        bokehPass.uniforms.maxblur.value = 0.0064 + (0.0044 - 0.0064) * b;
      }
      if (filmPass) {
        filmPass.uniforms.uTime.value = elapsed;
      }
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    if (!firstFramePainted) {
      firstFramePainted = true;
      canvasHost.classList.add('is-ready');
      poster?.classList.add('is-hidden');
      updateUI();
      scheduleAutoOpenIfEligible();
    }
  });

  // 12. Deterministic QA & Telemetry Interface
  window.__YOG_DEBUG__ = {
    liteMode,
    getState() {
      return {
        mode,
        spreadIndex,
        userPlaying,
        reduceMotion,
        stageInView,
        hasAutoTimer: autoTimer !== null,
        hasAutoOpenTimer: autoOpenTimer !== null
      };
    },
    setClosed() {
      clearAutoOpenTimer();
      clearAutoTimer();
      openingTween?.kill();
      transitionTween?.kill();
      mode = 'closed';
      spreadIndex = 0;
      displaySpreadIndex = 0;
      $('photoPanel').hidden = true;
      book.opening(0);
      goCamera(cameraPose('closed'), 0);
      updateUI(true);
    },
    setOpening(v) {
      clearAutoOpenTimer();
      clearAutoTimer();
      openingTween?.kill();
      transitionTween?.kill();
      mode = 'opening';
      displaySpreadIndex = 0;
      $('photoPanel').hidden = true;
      book.opening(v);
      const pClosed = cameraPose('closed');
      const pOpen = cameraPose('open');
      const t = clamp(v);
      Object.assign(camState, {
        x: pClosed.x + (pOpen.x - pClosed.x) * t,
        y: pClosed.y + (pOpen.y - pClosed.y) * t,
        z: pClosed.z + (pOpen.z - pClosed.z) * t,
        tx: pClosed.tx + (pOpen.tx - pClosed.tx) * t,
        ty: pClosed.ty + (pOpen.ty - pClosed.ty) * t,
        tz: pClosed.tz + (pOpen.tz - pClosed.tz) * t
      });
      updateUI(true);
    },
    setOverview(idx = 0) {
      clearAutoOpenTimer();
      clearAutoTimer();
      openingTween?.kill();
      transitionTween?.kill();
      userPlaying = false;
      spreadIndex = idx;
      displaySpreadIndex = idx;
      mode = 'open';
      activePhoto = null;
      $('photoPanel').hidden = true;
      book.overview(idx);
      goCamera(cameraPose('open'), 0);
      updateUI(true);
    },
    setTurn(fromIdx, toIdx, curlFraction) {
      clearAutoOpenTimer();
      clearAutoTimer();
      openingTween?.kill();
      transitionTween?.kill();
      userPlaying = false;
      mode = 'turning';
      spreadIndex = fromIdx;
      displaySpreadIndex = toIdx;
      $('photoPanel').hidden = true;
      goCamera(cameraPose('open'), 0);
      book.transition(fromIdx, toIdx, curlFraction * S.curlDuration, 0.35);
      updateUI(true);
    },
    inspectPhoto(hitIdx = 0) {
      const visibleHits = book.hits.filter((m) => {
        let p = m;
        while (p) {
          if (!p.visible) return false;
          p = p.parent;
        }
        return true;
      });
      if (visibleHits[hitIdx]) inspectPhoto(visibleHits[hitIdx]);
    },
    measurePerf(durationMs = 1000) {
      return new Promise((resolve) => {
        frameCounter = 0;
        perfCollector = { samples: [] };
        const start = performance.now();
        setTimeout(() => {
          const elapsed = performance.now() - start;
          const fps = Math.round((frameCounter / (elapsed / 1000)) * 10) / 10;
          const info = renderer.info;
          perfCollector = null;
          resolve({
            fps,
            frames: frameCounter,
            drawCalls: info.render.calls,
            triangles: info.render.triangles,
            geometries: info.memory.geometries,
            textures: info.memory.textures,
            pixelRatio: renderer.getPixelRatio(),
            liteMode
          });
        }, durationMs);
      });
    },
    async runFunctionalChecks() {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const results = {};
      results.openButtonRemoved = $('open') === null && Boolean($('heroWaBtn'));

      results.soundButtonRemoved = !$('sound');
      results.viewerToolsRemoved = !$('motion') && !$('fullscreen') && !document.querySelector('.kicker');

      results.bottomRightButtonsRemoved = !$('prev') && !$('play') && !$('next') && !$('corner');

      // 1. Wait for automatic 1.5s album opening (no button click!)
      for (let i = 0; i < 40 && mode !== 'open'; i++) {
        await wait(100);
      }
      results.opened =
        mode === 'open' &&
        spreadIndex === 0 &&
        !$('intro').hidden &&
        !$('intro').classList.contains('is-caption') &&
        !$('bottomBar').hidden;

      // 2. Hover pause & 3s resume
      canvas.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      results.hoverPaused = pointerHover === true && autoTimer === null;
      canvas.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
      results.hoverScheduledResume = pointerHover === false && autoTimer !== null;

      // 3. Inspect photo & close via Escape
      const firstPhoto = book.hits.find((m) => m.visible && m.userData.kind === 'photo');
      inspectPhoto(firstPhoto);
      await wait(450);
      results.photoOpened = mode === 'photo' && !$('photoPanel').hidden;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await wait(850);
      results.photoClosedViaEsc = mode === 'open' && $('photoPanel').hidden;

      // 4. Auto-turn to last spread (05 / 05) stops and shows "Watch again" + "Explore our work"
      window.__YOG_DEBUG__.setOverview(SPREADS.length - 2);
      userPlaying = true;
      lastSpreadSettledAt = performance.now() - 1000;
      resumeAt = 0;
      scheduleAuto();
      await wait(2800);
      results.lastSpreadStoppedWithTwoButtons =
        mode === 'open' &&
        spreadIndex === SPREADS.length - 1 &&
        autoTimer === null &&
        !$('again').hidden &&
        !$('exploreWork').hidden;

      viewAgain();
      await wait(1900);
      results.watchAgainReturned = mode === 'open' && spreadIndex === 0;

      return results;
    }
  };

  return { openAlbum };
}

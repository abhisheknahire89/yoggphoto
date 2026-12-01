/**
 * Central configuration for Yog Photography — The Book of Life.
 *
 * All timing parameters, rendering budgets, replaceable asset paths,
 * and data-driven pop-up spread definitions live in this single module.
 */

export const SETTINGS = {
    // Playback & transition timings (seconds)
    autoOpenDelay: 1.5,         // Automatically opens the closed album 1.5s after page load & album visible
    pageInterval: 1.5,          // Auto page-turning interval (test values between 1.5 and 3.0 seconds)
    autoInterval: 1.5,          // Alias kept for compatibility
    resumeDelay: 3.0,           // Wait 3s after pointer/photo/arrow interaction ends before resuming autoplay
    openingDuration: 1.85,      // Silky quintic front-cover + first-spread opening duration
    curlDuration: 0.75,         // Active page curl duration
    unfoldDuration: 0.90,       // Incoming pop-up unfolding duration
    outgoingFoldDuration: 0.50, // Outgoing pop-up collapsing duration

    // Background music settings
    musicVolume: 0.35,          // Seamless Shehnai loop target volume (~35%)
    musicDuckVolume: 0.14,      // Ducked volume during page-turn & paper-fold sound effects
    musicFadeSec: 2.0,          // Initial fade-in duration (seconds) on first visitor interaction

    // Scroll control settings ('none' = mouse/touchpad scrolls the webpage normally; book turns automatically)
    scrollMode: 'none',
    scrollViewportPerSpread: 0.55,
    scrollScrubSmooth: 0.55,
    scrollSnapThreshold: 45,
    scrollInertiaCooldownMs: 420,

    // Physical book dimensions (world units; 1 unit ≈ 10 cm)
    // Slightly wider & thinner proportions like a bespoke flush-mount Indian wedding album
    pageWidth: 3.74,
    pageDepth: 4.34,
    pageThickness: 0.022,
    stackThickness: 0.22,      // Sleeker bound page block with subtle fore-edge bow
    coverThickness: 0.062,     // Bevelled padded hardcover board thickness
    coverOverhang: 0.16,       // Realistic cover overhang beyond the page block

    // Tessellation & rendering quality budgets
    pageSegments: 56,
    pageDepthSegments: 10,     // Enables subtle diagonal corner twist during manual drag
    mobileSegments: 28,
    mobileDepthSegments: 5,
    maxDpr: 2.0,
    mobileDpr: 1.35,
    shadowSize: 2048,
    mobileShadowSize: 1024,
    idleDrift: true,
    depthOfField: true,        // Shallow DoF focused on cover title / pop-up (disabled on phones)
    ambientOcclusion: true,    // Subtle GTAO contact darkness (disabled on phones)
    filmGrain: true            // Subtle photographic film grain & vignette (disabled on phones)
};

/**
 * Replaceable external asset paths.
 * - Cutout PNGs live in `public/cutouts/` and are served at `/cutouts/<filename>.png`.
 * - Flat photos, textures, and audio live in `public/assets/`.
 * If a file is missing (or set to `''`), its procedural fallback renders seamlessly.
 */
export const ASSETS = {
    // Wedding spread cutouts (optimized alpha WebP in public/cutouts/)
    couple: '/cutouts/bride-groom.webp',
    familyBack: '/cutouts/family-back-row.webp',
    familyMidLeft: '/cutouts/family-middle-left.webp',
    familyMidRight: '/cutouts/family-middle-right.webp',
    familyFrontLeft: '/cutouts/family-front-left.webp',
    familyFrontRight: '/cutouts/family-front-right.webp',

    // Wedding printed flat photographs (optimized WebP in public/assets/)
    weddingLeft: '/assets/wedding-photo-left.webp',
    weddingRight: '/assets/wedding-photo-right.webp',

    // Environment & tactile PBR materials (Poly Haven CC0 2K desktop / 1K mobile WebP in public/assets/pbr/)
    room: '/assets/pbr/wooden_lounge_bg.webp',
    hdri: '/assets/pbr/wooden_lounge_1k.hdr',
    leatherDiff: '/assets/pbr/leather_diff_2k.webp',
    leatherNor: '/assets/pbr/leather_nor_2k.webp',
    leatherRough: '/assets/pbr/leather_rough_2k.webp',
    leatherDiffMobile: '/assets/pbr/leather_diff_1k.webp',
    leatherNorMobile: '/assets/pbr/leather_nor_1k.webp',
    leatherRoughMobile: '/assets/pbr/leather_rough_1k.webp',
    wood: '/assets/pbr/walnut_diff_2k.webp',
    woodNor: '/assets/pbr/walnut_nor_2k.webp',
    woodRough: '/assets/pbr/walnut_rough_2k.webp',
    woodMobile: '/assets/pbr/walnut_diff_1k.webp',
    woodNorMobile: '/assets/pbr/walnut_nor_1k.webp',
    woodRoughMobile: '/assets/pbr/walnut_rough_1k.webp',
    paper: '',           // /assets/paper-albedo.webp
    paperNormal: '',     // /assets/paper-normal.webp

    // Pre-wedding spread cutout & photos (Chapter 02)
    gardenCouple: '/cutouts/prewedding-couple.webp',
    preweddingLeft: '/assets/garden-left.webp',
    preweddingRight: '/assets/garden-right.webp',

    // Chapters 03–05 flat printed photographs (WebP in public/assets/)
    blessingsLeft: '/assets/blessings-left.webp',
    blessingsRight: '/assets/blessings-right.webp',
    sangeetLeft: '/assets/sangeet-left.webp',
    sangeetRight: '/assets/sangeet-right.webp',
    receptionLeft: '/assets/reception-left.webp',
    receptionRight: '/assets/reception-right.webp',

    // Background music & optional paper foley hooks (lazy-loaded on first user interaction)
    music: '/audio/shehnai.mp3',
    rustle: '',          // /assets/page-rustle.mp3
    fold: ''             // /assets/paper-fold.mp3
};

/**
 * Expected filenames for asset diagnostics and documentation.
 */
export const ASSET_MANIFEST = {
    couple: 'public/cutouts/bride-groom.png',
    familyBack: 'public/cutouts/family-back-row.png',
    familyMidLeft: 'public/cutouts/family-middle-left.png',
    familyMidRight: 'public/cutouts/family-middle-right.png',
    familyFrontLeft: 'public/cutouts/family-front-left.png',
    familyFrontRight: 'public/cutouts/family-front-right.png',
    gardenCouple: 'public/cutouts/prewedding-couple.png',
    weddingLeft: 'public/assets/wedding-photo-left.jpg',
    weddingRight: 'public/assets/wedding-photo-right.jpg',
    preweddingLeft: 'public/assets/garden-left.jpg',
    preweddingRight: 'public/assets/garden-right.jpg',
    blessingsLeft: 'public/assets/blessings-left.jpg',
    blessingsRight: 'public/assets/blessings-right.jpg',
    sangeetLeft: 'public/assets/sangeet-left.jpg',
    sangeetRight: 'public/assets/sangeet-right.jpg',
    receptionLeft: 'public/assets/reception-left.jpg',
    receptionRight: 'public/assets/reception-right.jpg',
    room: 'public/assets/pbr/wooden_lounge_bg.jpg',
    paper: 'public/assets/paper-albedo.jpg',
    paperNormal: 'public/assets/paper-normal.png',
    wood: 'public/assets/pbr/walnut_diff_2k.jpg',
    rustle: 'public/assets/page-rustle.mp3',
    fold: 'public/assets/paper-fold.mp3'
};

/**
 * Helper to construct a normalized pop-up layer descriptor.
 */
function layer(id, type, size, hinge, fold, startDelay, extra = {}) {
    return {
        id,
        type,
        asset: extra.asset || '',
        size,
        hinge,
        hingeAxis: extra.hingeAxis || 'x',
        parent: extra.parent || null,
        fold,
        startDelay,
        duration: extra.duration ?? 0.26,
        finalAngle: extra.finalAngle ?? 0,
        thickness: extra.thickness ?? 0.010, // ~1 mm physical printed cardstock thickness
        depth: extra.depth ?? 0,
        interactive: extra.interactive ?? (type === 'card'),
        label: extra.label || '',
        caption: extra.caption || '',
        color: extra.color || '#a65c3e',
        height: extra.height ?? 0.16,
        ...extra
    };
}

/**
 * Data-driven spread definitions (Chapters 01–02 here; Chapters 03–05 merged cleanly via `src/chapters.js`).
 */
export const SPREADS = [
    {
        id: 'wedding',
        folio: '01',
        title: 'The Wedding',
        subtitle: 'लग्न सोहळा  ·  CHAPTER 01',
        heroLine: 'Two souls, <br class="hero-br" /><em>one vow.</em>',
        color: '#9e432b',
        accent: '#d69032',
        photos: [
            {
                id: 'wedding-photo-left',
                asset: 'weddingLeft',
                label: 'The Varmala Exchange',
                caption: 'Fresh marigold and rose garlands under the mandap · Yog Photography',
                position: [-2.28, 0.014, 1.02],
                size: [1.74, 1.16],
                rotation: -0.075
            },
            {
                id: 'wedding-photo-right',
                asset: 'weddingRight',
                label: 'Mangalashtak Blessings',
                caption: 'Family showering rose petals and blossoms during the ceremony · Yog Photography',
                position: [2.28, 0.014, 1.02],
                size: [1.74, 1.16],
                rotation: 0.075
            }
        ],
        layers: [
            layer('base', 'platform', [2.88, 1.54], [0, 0.006, -0.28], 'box', 0.0, {
                height: 0.14,
                duration: 0.22
            }),
            layer('leftSteps', 'steps', [0.76, 0.84], [-1.82, 0.006, 0.04], 'parallel', 0.08, {
                height: 0.14,
                side: 'left',
                duration: 0.24
            }),
            layer('rightSteps', 'steps', [0.76, 0.84], [1.82, 0.006, 0.04], 'parallel', 0.08, {
                height: 0.14,
                side: 'right',
                duration: 0.24
            }),
            layer('leftRailBack', 'railing', [0.84, 0.42], [-1.84, 0.008, -0.44], 'hinge', 0.14, {
                duration: 0.22
            }),
            layer('rightRailBack', 'railing', [0.84, 0.42], [1.84, 0.008, -0.44], 'hinge', 0.14, {
                duration: 0.22
            }),
            layer('leftRailFront', 'railing', [0.68, 0.34], [-1.80, 0.008, 0.46], 'hinge', 0.16, {
                duration: 0.22
            }),
            layer('rightRailFront', 'railing', [0.68, 0.34], [1.80, 0.008, 0.46], 'hinge', 0.16, {
                duration: 0.22
            }),
            layer('pillarBL', 'pillar', [0.18, 2.26], [-1.32, 0.012, -0.62], 'hinge', 0.20, {
                parent: 'base',
                side: 'left',
                duration: 0.32
            }),
            layer('pillarBR', 'pillar', [0.18, 2.26], [1.32, 0.012, -0.62], 'hinge', 0.20, {
                parent: 'base',
                side: 'right',
                duration: 0.32
            }),
            layer('pillarFL', 'pillar', [0.18, 2.26], [-1.32, 0.012, 0.54], 'hinge', 0.22, {
                parent: 'base',
                side: 'left',
                duration: 0.32
            }),
            layer('pillarFR', 'pillar', [0.18, 2.26], [1.32, 0.012, 0.54], 'hinge', 0.22, {
                parent: 'base',
                side: 'right',
                duration: 0.32
            }),
            layer('roof', 'canopy', [2.98, 1.42], [0, 0.012, -0.04], 'floating', 0.20, {
                parent: 'base',
                height: 2.26,
                duration: 0.34
            }),
            layer('stageGarland', 'garland', [2.62, 0.22], [0, 0.008, 0.58], 'hinge', 0.44, {
                duration: 0.24
            }),
            layer('urnLeft', 'flowerUrn', [0.34, 0.44], [-1.42, 0.008, 0.60], 'hinge', 0.46, {
                duration: 0.22
            }),
            layer('urnRight', 'flowerUrn', [0.34, 0.44], [1.42, 0.008, 0.60], 'hinge', 0.46, {
                duration: 0.22
            }),
            layer('familyBack', 'card', [2.24, 1.46], [0, 0.060, -0.44], 'hinge', 0.48, {
                parent: 'base',
                asset: 'familyBack',
                height: 1.46,
                maxWidth: 2.35,
                label: 'Family · Back Row',
                caption: 'Close family gathered behind the wedding stage · Yog Photography',
                color: '#805d47',
                figureCount: 3,
                posture: 'standing',
                duration: 0.26,
                depth: 1
            }),
            layer('familyMidLeft', 'card', [0.92, 1.24], [-0.86, 0.012, -0.04], 'v-fold', 0.56, {
                parent: 'base',
                asset: 'familyMidLeft',
                height: 1.24,
                maxWidth: 1.05,
                label: 'Parents · Seated Left',
                caption: 'Parents seated beside the bride and groom · Yog Photography',
                color: '#6e6447',
                figureCount: 1,
                posture: 'seated',
                vAngle: 0.14,
                duration: 0.24,
                depth: 2
            }),
            layer('familyMidRight', 'card', [0.92, 1.24], [0.86, 0.012, -0.04], 'v-fold', 0.58, {
                parent: 'base',
                asset: 'familyMidRight',
                height: 1.24,
                maxWidth: 1.05,
                label: 'Family · Seated Right',
                caption: 'Elders seated on the mandap stage · Yog Photography',
                color: '#915640',
                figureCount: 1,
                posture: 'seated',
                vAngle: -0.14,
                duration: 0.24,
                depth: 2
            }),
            layer('couple', 'card', [1.10, 1.56], [0, 0.012, 0.18], 'hinge', 0.64, {
                parent: 'base',
                asset: 'couple',
                height: 1.56,
                maxWidth: 1.45,
                label: 'Bride & Groom',
                caption: 'The Maharashtrian wedding portrait · Yog Photography',
                color: '#a33e30',
                figureCount: 2,
                posture: 'hero',
                duration: 0.28,
                depth: 3
            }),
            layer('familyFrontLeft', 'card', [0.94, 0.72], [-0.94, 0.008, 0.44], 'v-fold', 0.70, {
                asset: 'familyFrontLeft',
                height: 0.72,
                maxWidth: 1.02,
                label: 'Children · Front Left',
                caption: 'Youngest members of the family seated at the front · Yog Photography',
                color: '#886148',
                figureCount: 1,
                posture: 'edge-seated',
                vAngle: 0.16,
                duration: 0.24,
                depth: 4
            }),
            layer('familyFrontRight', 'card', [0.82, 0.92], [0.94, 0.008, 0.44], 'v-fold', 0.72, {
                asset: 'familyFrontRight',
                height: 0.92,
                maxWidth: 0.92,
                label: 'Siblings · Front Right',
                caption: 'Cousins and siblings seated at the stage edge · Yog Photography',
                color: '#7c5342',
                figureCount: 1,
                posture: 'edge-seated',
                vAngle: -0.16,
                duration: 0.24,
                depth: 4
            })
        ]
    },

    {
        id: 'garden-test',
        folio: '02',
        title: 'Before Forever',
        subtitle: 'PRE-WEDDING  ·  CHAPTER 02',
        heroLine: 'Golden hours <br class="hero-br" /><em>before forever.</em>',
        color: '#5a6845',
        accent: '#c79a4b',
        photos: [
            {
                id: 'garden-photo-left',
                asset: 'preweddingLeft',
                label: 'Golden Hour Walk',
                caption: 'Late-afternoon pre-wedding stroll in the botanical gardens · Yog Photography',
                position: [-2.28, 0.014, 1.02],
                size: [1.74, 1.16],
                rotation: -0.075
            },
            {
                id: 'garden-photo-right',
                asset: 'preweddingRight',
                label: 'Twilight String Lights',
                caption: 'Evening portraits beneath warm garden lights · Yog Photography',
                position: [2.28, 0.014, 1.02],
                size: [1.74, 1.16],
                rotation: 0.075
            }
        ],
        layers: [
            layer('gardenBase', 'platform', [2.46, 1.28], [0, 0.008, -0.30], 'box', 0.0, {
                height: 0.16,
                duration: 0.22
            }),
            layer('foliageLeft', 'foliage', [0.85, 0.88], [-1.42, 0.012, -0.48], 'v-fold', 0.14, {
                vAngle: 0.22,
                duration: 0.28
            }),
            layer('foliageRight', 'foliage', [0.85, 0.88], [1.42, 0.012, -0.48], 'v-fold', 0.16, {
                vAngle: -0.22,
                duration: 0.28
            }),
            layer('swing', 'swing', [1.84, 1.62], [0, 0.02, -0.22], 'hinge', 0.24, {
                parent: 'gardenBase',
                duration: 0.36
            }),
            layer('lights', 'lights', [2.52, 1.88], [0, 0.012, -0.92], 'hinge', 0.36, {
                duration: 0.34
            }),
            layer('gardenCouple', 'card', [1.02, 1.48], [0, 0.012, 0.24], 'hinge', 0.64, {
                parent: 'gardenBase',
                asset: 'gardenCouple',
                height: 1.48,
                maxWidth: 1.35,
                label: 'Pre-Wedding Couple',
                caption: 'Evening garden portrait · Yog Photography',
                color: '#6b7857',
                figureCount: 2,
                posture: 'hero',
                duration: 0.30,
                depth: 4
            })
        ]
    }
];

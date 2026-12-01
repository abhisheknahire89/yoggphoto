/**
 * Extended Wedding Celebration Chapters (Chapters 03–05) for Yog Photography — The Book of Life.
 * Kept in a dedicated data module and merged idempotently into `SPREADS` and `ASSETS`
 * so all 5 chapters remain active seamlessly.
 */

import { SETTINGS, ASSETS, SPREADS } from './config.js';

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
    thickness: extra.thickness ?? 0.010,
    depth: extra.depth ?? 0,
    interactive: extra.interactive ?? (type === 'card'),
    label: extra.label || '',
    caption: extra.caption || '',
    color: extra.color || '#a65c3e',
    height: extra.height ?? 0.16,
    ...extra
  };
}

export const EXTRA_ASSETS = {
  blessingsLeft: '/assets/blessings-left.webp',
  blessingsRight: '/assets/blessings-right.webp',
  sangeetLeft: '/assets/sangeet-left.webp',
  sangeetRight: '/assets/sangeet-right.webp',
  receptionLeft: '/assets/reception-left.webp',
  receptionRight: '/assets/reception-right.webp'
};

export const EXTRA_SPREADS = [
  {
    id: 'haldi-blessings',
    folio: '03',
    title: 'Haldi & Blessings',
    subtitle: 'आशीर्वाद सोहळा  ·  CHAPTER 03',
    heroLine: 'Turmeric light, <br class="hero-br" /><em>elders’ blessings.</em>',
    color: '#b8791e',
    accent: '#e2a32e',
    photos: [
      {
        id: 'blessings-photo-left',
        asset: 'blessingsLeft',
        label: 'Elders & Blessings',
        caption: 'Warm blessings from parents before the rituals · Yog Photography',
        position: [-2.28, 0.014, 1.02],
        size: [1.74, 1.16],
        rotation: -0.070
      },
      {
        id: 'blessings-photo-right',
        asset: 'blessingsRight',
        label: 'Morning Smiles',
        caption: 'Laughter and marigold mornings with the youngest cousins · Yog Photography',
        position: [2.28, 0.014, 1.02],
        size: [1.74, 1.16],
        rotation: 0.070
      }
    ],
    layers: [
      layer('blessBase', 'platform', [2.72, 1.42], [0, 0.008, -0.24], 'box', 0.0, {
        height: 0.14,
        duration: 0.22
      }),
      layer('blessRailL', 'railing', [0.82, 0.40], [-1.74, 0.008, -0.22], 'hinge', 0.12, {
        duration: 0.22
      }),
      layer('blessRailR', 'railing', [0.82, 0.40], [1.74, 0.008, -0.22], 'hinge', 0.14, {
        duration: 0.22
      }),
      layer('blessFoliageL', 'foliage', [0.78, 0.84], [-1.52, 0.012, -0.58], 'v-fold', 0.16, {
        vAngle: 0.20,
        duration: 0.26
      }),
      layer('blessFoliageR', 'foliage', [0.78, 0.84], [1.52, 0.012, -0.58], 'v-fold', 0.18, {
        vAngle: -0.20,
        duration: 0.26
      }),
      layer('blessGarland', 'garland', [2.48, 0.22], [0, 0.008, 0.56], 'hinge', 0.34, {
        duration: 0.24
      }),
      layer('blessUrnL', 'flowerUrn', [0.34, 0.44], [-1.34, 0.008, 0.58], 'hinge', 0.36, {
        duration: 0.22
      }),
      layer('blessUrnR', 'flowerUrn', [0.34, 0.44], [1.34, 0.008, 0.58], 'hinge', 0.38, {
        duration: 0.22
      }),
      layer('blessParentsL', 'card', [0.96, 1.32], [-0.66, 0.012, -0.10], 'v-fold', 0.48, {
        parent: 'blessBase',
        asset: 'familyMidLeft',
        height: 1.32,
        maxWidth: 1.10,
        label: 'Bride’s Parents',
        caption: 'Seated for the morning blessing ceremony · Yog Photography',
        color: '#6e6447',
        figureCount: 1,
        posture: 'seated',
        vAngle: 0.12,
        duration: 0.26,
        depth: 2
      }),
      layer('blessParentsR', 'card', [0.96, 1.32], [0.66, 0.012, -0.10], 'v-fold', 0.52, {
        parent: 'blessBase',
        asset: 'familyMidRight',
        height: 1.32,
        maxWidth: 1.10,
        label: 'Groom’s Family',
        caption: 'Sharing joyous family traditions · Yog Photography',
        color: '#915640',
        figureCount: 1,
        posture: 'seated',
        vAngle: -0.12,
        duration: 0.26,
        depth: 2
      }),
      layer('blessKids', 'card', [1.04, 0.82], [0, 0.008, 0.38], 'hinge', 0.62, {
        asset: 'familyFrontLeft',
        height: 0.82,
        maxWidth: 1.15,
        label: 'Little Cousins',
        caption: 'Front-row laughter during the festivities · Yog Photography',
        color: '#b8791e',
        figureCount: 2,
        posture: 'edge-seated',
        duration: 0.26,
        depth: 4
      })
    ]
  },

  {
    id: 'sangeet-evening',
    folio: '04',
    title: 'Sangeet Evening',
    subtitle: 'संगीत संध्या  ·  CHAPTER 04',
    heroLine: 'Music, laughter, <br class="hero-br" /><em>shared joy.</em>',
    color: '#6e324b',
    accent: '#d8a448',
    photos: [
      {
        id: 'sangeet-photo-left',
        asset: 'sangeetLeft',
        label: 'Friends of the Couple',
        caption: 'Dressed in festive silk for an unforgettable Sangeet night · Yog Photography',
        position: [-2.28, 0.014, 1.02],
        size: [1.74, 1.16],
        rotation: -0.075
      },
      {
        id: 'sangeet-photo-right',
        asset: 'sangeetRight',
        label: 'Evening Celebrations',
        caption: 'Music, applause, and warm family portraits · Yog Photography',
        position: [2.28, 0.014, 1.02],
        size: [1.74, 1.16],
        rotation: 0.075
      }
    ],
    layers: [
      layer('sangeetBase', 'platform', [2.76, 1.46], [0, 0.008, -0.26], 'box', 0.0, {
        height: 0.15,
        duration: 0.22
      }),
      layer('sangeetStepsL', 'steps', [0.72, 0.80], [-1.74, 0.008, 0.02], 'parallel', 0.08, {
        height: 0.15,
        side: 'left',
        duration: 0.24
      }),
      layer('sangeetStepsR', 'steps', [0.72, 0.80], [1.74, 0.008, 0.02], 'parallel', 0.10, {
        height: 0.15,
        side: 'right',
        duration: 0.24
      }),
      layer('sangeetPillarL', 'pillar', [0.18, 2.04], [-1.28, 0.012, -0.54], 'hinge', 0.18, {
        parent: 'sangeetBase',
        side: 'left',
        duration: 0.30
      }),
      layer('sangeetPillarR', 'pillar', [0.18, 2.04], [1.28, 0.012, -0.54], 'hinge', 0.20, {
        parent: 'sangeetBase',
        side: 'right',
        duration: 0.30
      }),
      layer('sangeetLights', 'lights', [2.68, 2.02], [0, 0.012, -0.78], 'hinge', 0.26, {
        duration: 0.32
      }),
      layer('sangeetGarland', 'garland', [2.52, 0.22], [0, 0.008, 0.56], 'hinge', 0.38, {
        duration: 0.24
      }),
      layer('sangeetFriends', 'card', [1.96, 1.48], [0, 0.060, -0.36], 'hinge', 0.46, {
        parent: 'sangeetBase',
        asset: 'familyBack',
        height: 1.48,
        maxWidth: 2.25,
        label: 'Cousins & Friends',
        caption: 'Cheering on the couple beneath the Sangeet lights · Yog Photography',
        color: '#6e324b',
        figureCount: 3,
        posture: 'standing',
        duration: 0.26,
        depth: 1
      }),
      layer('sangeetCouple', 'card', [0.96, 1.44], [-0.52, 0.012, 0.18], 'v-fold', 0.56, {
        parent: 'sangeetBase',
        asset: 'gardenCouple',
        height: 1.44,
        maxWidth: 1.20,
        label: 'The Couple',
        caption: 'Hand-in-hand on the Sangeet stage · Yog Photography',
        color: '#6e324b',
        figureCount: 2,
        posture: 'hero',
        vAngle: 0.10,
        duration: 0.28,
        depth: 3
      }),
      layer('sangeetSiblings', 'card', [0.86, 1.02], [0.64, 0.012, 0.22], 'v-fold', 0.62, {
        parent: 'sangeetBase',
        asset: 'familyFrontRight',
        height: 1.02,
        maxWidth: 0.98,
        label: 'Siblings & Relatives',
        caption: 'Sharing the evening celebration · Yog Photography',
        color: '#7c5342',
        figureCount: 2,
        posture: 'edge-seated',
        vAngle: -0.14,
        duration: 0.26,
        depth: 4
      })
    ]
  },

  {
    id: 'grand-reception',
    folio: '05',
    title: 'The Reception',
    subtitle: 'स्वागत सोहळा  ·  CHAPTER 05',
    heroLine: 'Forever <br class="hero-br" /><em>begins tonight.</em>',
    color: '#7c2b33',
    accent: '#cfa35c',
    photos: [
      {
        id: 'reception-photo-left',
        asset: 'receptionLeft',
        label: 'Shower of Blessings',
        caption: 'Rose petals and joyful wishes from the entire family · Yog Photography',
        position: [-2.28, 0.014, 1.02],
        size: [1.74, 1.16],
        rotation: -0.075
      },
      {
        id: 'reception-photo-right',
        asset: 'receptionRight',
        label: 'Mr. & Mrs.',
        caption: 'A timeless portrait to close Volume 01 · Yog Photography',
        position: [2.28, 0.014, 1.02],
        size: [1.74, 1.16],
        rotation: 0.075
      }
    ],
    layers: [
      layer('recBase', 'platform', [2.88, 1.50], [0, 0.008, -0.26], 'box', 0.0, {
        height: 0.15,
        duration: 0.22
      }),
      layer('recStepsL', 'steps', [0.76, 0.84], [-1.82, 0.008, 0.04], 'parallel', 0.08, {
        height: 0.15,
        side: 'left',
        duration: 0.24
      }),
      layer('recStepsR', 'steps', [0.76, 0.84], [1.82, 0.008, 0.04], 'parallel', 0.10, {
        height: 0.15,
        side: 'right',
        duration: 0.24
      }),
      layer('recRailL', 'railing', [0.74, 0.36], [-1.80, 0.008, 0.46], 'hinge', 0.14, {
        duration: 0.22
      }),
      layer('recRailR', 'railing', [0.74, 0.36], [1.80, 0.008, 0.46], 'hinge', 0.16, {
        duration: 0.22
      }),
      layer('recPillarBL', 'pillar', [0.18, 2.24], [-1.32, 0.012, -0.60], 'hinge', 0.18, {
        parent: 'recBase',
        side: 'left',
        duration: 0.30
      }),
      layer('recPillarBR', 'pillar', [0.18, 2.24], [1.32, 0.012, -0.60], 'hinge', 0.18, {
        parent: 'recBase',
        side: 'right',
        duration: 0.30
      }),
      layer('recPillarFL', 'pillar', [0.18, 2.24], [-1.32, 0.012, 0.52], 'hinge', 0.20, {
        parent: 'recBase',
        side: 'left',
        duration: 0.30
      }),
      layer('recPillarFR', 'pillar', [0.18, 2.24], [1.32, 0.012, 0.52], 'hinge', 0.20, {
        parent: 'recBase',
        side: 'right',
        duration: 0.30
      }),
      layer('recRoof', 'canopy', [2.96, 1.40], [0, 0.012, -0.04], 'floating', 0.20, {
        parent: 'recBase',
        height: 2.24,
        duration: 0.34
      }),
      layer('recLights', 'lights', [2.62, 1.96], [0, 0.012, -0.96], 'hinge', 0.30, {
        duration: 0.32
      }),
      layer('recUrnL', 'flowerUrn', [0.34, 0.44], [-1.42, 0.008, 0.58], 'hinge', 0.40, {
        duration: 0.22
      }),
      layer('recUrnR', 'flowerUrn', [0.34, 0.44], [1.42, 0.008, 0.58], 'hinge', 0.42, {
        duration: 0.22
      }),
      layer('recParentsL', 'card', [0.92, 1.26], [-0.88, 0.012, -0.06], 'v-fold', 0.50, {
        parent: 'recBase',
        asset: 'familyMidLeft',
        height: 1.26,
        maxWidth: 1.05,
        label: 'Bride’s Parents',
        caption: 'Welcoming guests at the evening reception · Yog Photography',
        color: '#7c2b33',
        figureCount: 1,
        posture: 'seated',
        vAngle: 0.14,
        duration: 0.26,
        depth: 2
      }),
      layer('recParentsR', 'card', [0.92, 1.26], [0.88, 0.012, -0.06], 'v-fold', 0.52, {
        parent: 'recBase',
        asset: 'familyMidRight',
        height: 1.26,
        maxWidth: 1.05,
        label: 'Groom’s Parents',
        caption: 'Celebrating the newlyweds together · Yog Photography',
        color: '#7c2b33',
        figureCount: 1,
        posture: 'seated',
        vAngle: -0.14,
        duration: 0.26,
        depth: 2
      }),
      layer('recCouple', 'card', [1.12, 1.58], [0, 0.012, 0.16], 'hinge', 0.60, {
        parent: 'recBase',
        asset: 'couple',
        height: 1.58,
        maxWidth: 1.45,
        label: 'The Newlyweds',
        caption: 'Forever begins here · Yog Photography',
        color: '#7c2b33',
        figureCount: 2,
        posture: 'hero',
        duration: 0.28,
        depth: 3
      })
    ]
  }
];

export function ensureExtendedAlbumConfig() {
  SETTINGS.autoOpenDelay ??= 1.5;
  SETTINGS.pageInterval ??= 1.5;
  SETTINGS.openingDuration = 1.85;
  SETTINGS.resumeDelay = 3.0;
  SETTINGS.scrollMode = 'none';
  SETTINGS.closedHeroLine ??= 'Every celebration, <br class="hero-br" /><em>a living chapter.</em>';
  const fallbackHeroLines = {
    wedding: 'Two souls, <br class="hero-br" /><em>one vow.</em>',
    'garden-test': 'Golden hours <br class="hero-br" /><em>before forever.</em>',
    'haldi-blessings': 'Turmeric light, <br class="hero-br" /><em>elders’ blessings.</em>',
    'sangeet-evening': 'Music, laughter, <br class="hero-br" /><em>shared joy.</em>',
    'grand-reception': 'Forever <br class="hero-br" /><em>begins tonight.</em>'
  };
  for (const sp of SPREADS) {
    if (fallbackHeroLines[sp.id]) {
      sp.heroLine = fallbackHeroLines[sp.id];
    }
  }
  SETTINGS.musicVolume ??= 0.35;
  SETTINGS.musicDuckVolume ??= 0.14;
  SETTINGS.musicFadeSec ??= 2.0;
  ASSETS.music ||= '/audio/shehnai.mp3';
  if (SETTINGS.scrollViewportPerSpread > 0.6) {
    SETTINGS.scrollViewportPerSpread = 0.55;
  }
  for (const [k, v] of Object.entries(EXTRA_ASSETS)) {
    if (!ASSETS[k]) ASSETS[k] = v;
  }
  const existingIds = new Set(SPREADS.map((s) => s.id));
  for (const sp of EXTRA_SPREADS) {
    if (!existingIds.has(sp.id)) {
      SPREADS.push(sp);
      existingIds.add(sp.id);
    }
  }
}

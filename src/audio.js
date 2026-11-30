/**
 * Lazy-loaded Shehnai background music & tactile paper-foley ducking controller.
 *
 * - Lazy-creates `<audio preload="none">` so first page load / LCP is never delayed.
 * - Remembers on/off preference in `localStorage` (wrapped in try/catch); defaults to OFF
 *   when `prefers-reduced-motion` is active, otherwise ON (waiting for first user gesture).
 * - Starts playback on the visitor's first click, tap, key press, or scroll anywhere on
 *   the page when sound is enabled, fading in smoothly over 2 seconds to `SETTINGS.musicVolume` (~35%).
 * - Pulses the header sound icon gently until unlocked or muted.
 * - Ducks background music smoothly during page-turn / paper-fold foley (synthesizing soft
 *   tactile paper-rustle foley via Web Audio if external foley MP3s are not configured).
 * - Fades out smoothly when scrolling into the business sections and fades back in on return.
 * - Pauses when the browser tab is hidden and resumes when visible.
 */

import { SETTINGS as S, ASSETS } from './config.js';

const STORAGE_KEY = 'yog_sound_enabled';

function readStoredChoice() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {}
  return null;
}

function writeStoredChoice(enabled) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(Boolean(enabled)));
  } catch {}
}

let singleton = null;

export function getAudioController() {
  if (singleton) return singleton;

  let soundOn = Boolean(S.soundEnabled);
  let unlocked = false;
  let inAlbumSection = true;
  let ducked = false;
  let audioEl = null;
  let webAudioCtx = null;
  let duckTimer = null;
  const volProxy = { v: 0 };
  let fadeRaf = null;

  function cancelFade() {
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  const getBtn = () => document.getElementById('sound');

  function ensureAudioElement() {
    if (audioEl) return audioEl;
    const src = ASSETS.music || '/audio/shehnai.mp3';
    audioEl = new Audio();
    audioEl.preload = 'none';
    audioEl.loop = true;
    audioEl.volume = 0;
    audioEl.src = src;
    return audioEl;
  }

  function computeTargetVolume() {
    if (!soundOn || !unlocked || !inAlbumSection || document.hidden) return 0;
    const base = S.musicVolume ?? 0.35;
    const duck = S.musicDuckVolume ?? 0.14;
    return ducked ? Math.min(base, duck) : base;
  }

  function syncButtonUI() {
    const btn = getBtn();
    if (!btn) return;
    const label = soundOn ? 'Sound on' : 'Sound off';
    btn.setAttribute('aria-pressed', String(soundOn));
    btn.setAttribute('aria-label', `${label} (toggle background music)`);
    btn.setAttribute('title', `${label} — Sound on / Sound off`);
    btn.dataset.soundState = soundOn ? 'on' : 'off';

    // Gentle pulse while sound is ON but waiting for the visitor's first gesture to unlock audio
    const shouldPulse = soundOn && !unlocked;
    btn.classList.toggle('is-pulsing', shouldPulse);
  }

  function rampVolume(durationSec = 0.65) {
    const target = computeTargetVolume();
    cancelFade();

    if (target > 0) {
      const el = ensureAudioElement();
      if (el.paused) {
        el.volume = volProxy.v;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            unlocked = false;
            syncButtonUI();
          });
        }
      }
    }

    if (!audioEl) return;

    const startVal = volProxy.v;
    const startTime = performance.now();
    const durMs = Math.max(80, durationSec * 1000);

    const step = (now) => {
      const u = Math.min(1, (now - startTime) / durMs);
      const eased = u * u * (3 - 2 * u);
      volProxy.v = startVal + (target - startVal) * eased;
      if (audioEl) {
        audioEl.volume = Math.max(0, Math.min(1, volProxy.v));
      }
      if (u < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        if (target <= 0.001 && audioEl && !audioEl.paused) {
          audioEl.pause();
        }
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function tryUnlockAndStart(isInitialFade = true) {
    if (!soundOn) return;
    const wasUnlocked = unlocked;
    unlocked = true;
    syncButtonUI();

    const el = ensureAudioElement();
    if (inAlbumSection && !document.hidden) {
      el.volume = volProxy.v;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            unlocked = true;
            syncButtonUI();
            rampVolume(!wasUnlocked && isInitialFade ? (S.musicFadeSec ?? 2.0) : 0.75);
          })
          .catch(() => {
            // Scroll alone may not satisfy autoplay policy in all browsers; keep listening for click/tap/keydown!
            unlocked = false;
            syncButtonUI();
          });
      } else {
        rampVolume(!wasUnlocked && isInitialFade ? (S.musicFadeSec ?? 2.0) : 0.75);
      }
    }
  }

  function onFirstGesture(e) {
    if (unlocked) return;
    // Ignore clicks directly on the #sound button itself because its click handler manages toggle
    if (e?.target?.closest?.('#sound')) return;
    if (soundOn) {
      tryUnlockAndStart(true);
    }
  }

  const gestureEvents = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'];
  for (const evt of gestureEvents) {
    window.addEventListener(evt, onFirstGesture, { passive: true, capture: true });
  }

  function setSoundEnabled(next, persist = true) {
    soundOn = Boolean(next);
    if (persist) writeStoredChoice(soundOn);
    if (soundOn) {
      tryUnlockAndStart(!unlocked);
    } else {
      rampVolume(0.35);
    }
    syncButtonUI();
  }

  function toggleSound() {
    // Direct click on #sound is a trusted user gesture!
    const next = !soundOn;
    soundOn = next;
    writeStoredChoice(soundOn);
    if (soundOn) {
      unlocked = false;
      tryUnlockAndStart(true);
    } else {
      rampVolume(0.35);
      syncButtonUI();
    }
  }

  function setInAlbumSection(inView) {
    const next = Boolean(inView);
    if (inAlbumSection === next) return;
    inAlbumSection = next;
    if (unlocked && soundOn) {
      rampVolume(inAlbumSection ? 0.9 : 0.85);
    }
  }

  function setReduceMotionOverride(isReduceMotion) {
    if (isReduceMotion && soundOn) {
      setSoundEnabled(false, false);
    }
    syncButtonUI();
  }

  /**
   * Plays subtle page-rustle / paper-fold sound effect (external asset if configured,
   * otherwise ultra-soft filtered paper noise via Web Audio) and ducks Shehnai briefly.
   */
  function triggerPageTurnFoley(kind = 'rustle') {
    if (!soundOn || !unlocked || document.hidden || !inAlbumSection) return;

    // Duck background Shehnai smoothly during the turn
    ducked = true;
    rampVolume(0.18);
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = setTimeout(() => {
      duckTimer = null;
      ducked = false;
      rampVolume(0.65);
    }, 920);

    const extPath = ASSETS[kind];
    if (extPath) {
      try {
        const sfx = new Audio(extPath);
        sfx.volume = 0.24;
        sfx.play().catch(() => {});
        return;
      } catch {}
    }

    // Subtle procedural paper-rustle foley via Web Audio
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      webAudioCtx ||= new Ctx();
      if (webAudioCtx.state === 'suspended') webAudioCtx.resume().catch(() => {});
      const dur = kind === 'fold' ? 0.24 : 0.36;
      const sampleRate = webAudioCtx.sampleRate;
      const len = Math.floor(sampleRate * dur);
      const buf = webAudioCtx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.7);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = webAudioCtx.createBufferSource();
      src.buffer = buf;
      const filter = webAudioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = kind === 'fold' ? 950 : 1450;
      filter.Q.value = 0.9;
      const gain = webAudioCtx.createGain();
      gain.gain.value = 0.055;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(webAudioCtx.destination);
      src.start();
    } catch {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelFade();
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
    } else if (soundOn && unlocked && inAlbumSection) {
      volProxy.v = 0.04;
      rampVolume(0.8);
    }
  });

  function bindHeaderButton() {
    const btn = getBtn();
    if (!btn || btn.dataset.bound === 'true') {
      syncButtonUI();
      return;
    }
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => toggleSound());
    syncButtonUI();
  }

  singleton = {
    bindHeaderButton,
    syncButtonUI,
    toggleSound,
    setSoundEnabled,
    setInAlbumSection,
    setReduceMotionOverride,
    triggerPageTurnFoley,
    getState: () => ({
      soundOn,
      unlocked,
      inAlbumSection,
      ducked,
      paused: audioEl ? audioEl.paused : true,
      volume: audioEl ? Math.round(audioEl.volume * 1000) / 1000 : 0,
      src: audioEl ? audioEl.getAttribute('src') || audioEl.src : ASSETS.music || '/audio/shehnai.mp3'
    })
  };

  return singleton;
}

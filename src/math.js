/**
 * Core mathematical utilities for physical paper curling, pop-up linkage kinematics,
 * and synchronized spread transition timelines.
 */

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));

export const smooth = (v) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

export const smoother = (v) => {
  const t = clamp(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/**
 * Mechanical ease-out with very subtle paper settling at the end (no rubber bounce).
 * Decelerates smoothly like heavy cardstock coming to rest against a stop.
 */
export const mechanicalEaseOut = (v) => {
  const t = clamp(v);
  const base = 1 - Math.pow(1 - t, 3.2);
  // Subtle micro-settle damped envelope (< 0.4% amplitude) near completion
  const settle = Math.sin(t * Math.PI * 2) * Math.pow(1 - t, 2) * 0.004;
  return clamp(base + settle, 0, 1);
};

/**
 * Constant-arc-length paper curl along the X axis (spine fixed at x = 0, y = 0).
 *
 * Physical model:
 * A sheet of width `W` is parameterized by normalized arc-length `u ∈ [0, 1]`.
 * Its tangent angle θ(u) varies quadratically along the leaf so the paper stays
 * stiffer near the bound spine and curls smoothly toward the free outer edge:
 *   θ(u) = θ_start + κ1 * u + κ2 * u²
 * Because ds = W du and dx = cos(θ) ds, dy = sin(θ) ds, numerical Simpson/midpoint
 * integration of the unit tangent vector strictly preserves page length `W` for all t.
 *
 * When `offset !== 0` (page thickness ±T/2), the point is displaced along the unit
 * surface normal (-sin θ, cos θ) so front and back faces maintain uniform thickness
 * without shearing or tearing.
 *
 * @param {number} u - Normalized distance from spine [0, 1]
 * @param {number} width - Physical page width in world units
 * @param {number} t - Turn progress [0 = flat on right, 1 = flat on left]
 * @param {number} offset - Normal offset for sheet thickness (default 0)
 * @param {number} cornerTwist - Optional subtle extra curl at lower corner during drag [0, 0.35]
 * @returns {[number, number, number]} [x, y, tangentAngle]
 */
export function curlPoint(u, width, t, offset = 0, cornerTwist = 0) {
  const tc = clamp(t);
  const uc = clamp(u);

  if (tc <= 1e-6) {
    return [width * uc, offset, 0];
  }
  if (tc >= 1 - 1e-6) {
    return [-width * uc, -offset, Math.PI];
  }

  // Smooth bell-shaped curvature envelope peaking mid-turn
  const bell = Math.sin(Math.PI * tc);
  // Curvature increases gently with drag twist; kept moderate so heavy album cardstock bends naturally
  const totalBend = (1.18 + cornerTwist * 0.55) * bell;

  // Spine hinge angle leads slightly ahead of the outer edge so the page arches up naturally
  // Ensure theta(0) >= 0 and theta(1) <= PI so the page never dips below the book surface (y >= 0)
  const thetaCenter = Math.PI * tc;
  // Asymmetric weighting: stiffer near spine (u=0), fuller bend toward outer edge (u=1)
  const k1 = totalBend * 0.55;
  const k2 = totalBend * 0.45;
  // Mean tangent angle of (k1*u + k2*u^2) over [0,1] is k1/2 + k2/3
  const meanOffset = k1 * 0.5 + k2 / 3;
  // Clamp base angle so tangent at spine never points below horizontal (theta0 >= 0)
  // and tangent at outer edge never curls past PI into the left stack
  const rawTheta0 = thetaCenter - meanOffset;
  const maxTheta0 = Math.max(0, Math.PI - totalBend);
  const theta0 = clamp(rawTheta0, 0, maxTheta0);

  if (uc <= 1e-7) {
    const nx = -Math.sin(theta0);
    const ny = Math.cos(theta0);
    return [offset * nx, offset * ny, theta0];
  }

  // Midpoint quadrature over 16 sub-intervals preserves arc length to < 1e-5
  const steps = 16;
  const du = uc / steps;
  let x = 0;
  let y = 0;
  for (let i = 0; i < steps; i++) {
    const um = (i + 0.5) * du;
    const th = theta0 + k1 * um + k2 * um * um;
    x += Math.cos(th);
    y += Math.sin(th);
  }
  const scale = width * du;
  x *= scale;
  y *= scale;

  const endTheta = theta0 + k1 * uc + k2 * uc * uc;
  const px = x - offset * Math.sin(endTheta);
  const py = y + offset * Math.cos(endTheta);
  return [px, py, endTheta];
}

/**
 * Computes the normalized fold progress [0, 1] of a single pop-up layer given
 * overall spread opening progress, layer delay, and layer fold duration.
 */
export function layerProgress(progress, delay = 0, duration = 0.28) {
  return smooth((progress - delay) / Math.max(0.001, duration));
}

/**
 * Computes physically believable four-bar parallelogram linkage kinematics.
 * A parallel pop-up platform of lift height `H` connected by hinged vertical risers
 * rises along a circular arc:
 *   angle = (PI/2) * t   (0 = flat on page, PI/2 = upright)
 *   liftY = H * sin(angle)
 *   shiftZ = H * (cos(angle) - 1)  (slides slightly forward/back as risers rotate up)
 *
 * @param {number} t - Layer progress [0, 1]
 * @param {number} height - Full deployed height
 * @returns {{ liftY: number, shiftZ: number, strutAngle: number }}
 */
export function parallelLinkage(t, height) {
  const tc = clamp(t);
  const angle = (Math.PI / 2) * tc;
  return {
    liftY: height * Math.sin(angle),
    shiftZ: height * (1 - Math.cos(angle)) * 0.38, // constrained dual-hinge travel
    strutAngle: (Math.PI / 2) * (1 - tc)
  };
}

/**
 * Computes collapsible box-fold geometry shear angle and rise height.
 * A box fold flattens completely onto the page at t = 0 and squares to 90° at t = 1.
 *
 * @param {number} t - Layer progress [0, 1]
 * @param {number} height - Full box height
 * @returns {{ foldAngle: number, topY: number, topShiftZ: number }}
 */
export function boxFoldKinematics(t, height) {
  const tc = clamp(t);
  const theta = (Math.PI / 2) * tc;
  return {
    foldAngle: (Math.PI / 2) * (1 - tc),
    topY: height * Math.sin(theta),
    topShiftZ: height * Math.cos(theta)
  };
}

/**
 * Synchronized page-turn timeline coordinator.
 *
 * Guarantees zero geometry collision between the turning leaf and pop-up structures:
 * 1. Outgoing spread folds down rapidly (`0 .. outgoingFoldDuration`, default 0.55s)
 *    so the sweeping page clears all tall structures.
 * 2. Page curls across (`0 .. curlDuration`, default 0.80s) with slight delayed lift
 *    in the first ~12% while tall front cutouts duck flat.
 * 3. Incoming spread begins unfolding at 78% of `curlDuration` (0.624s), rising cleanly
 *    in the cleared space behind the turning leaf over `unfoldDuration` (1.0s).
 *
 * @param {number} seconds - Elapsed transition time in seconds
 * @param {number} curl - Curl duration in seconds (default 0.8)
 * @param {number} unfold - Incoming unfold duration in seconds (default 1.0)
 * @param {number} outgoing - Outgoing collapse duration in seconds (default 0.55)
 * @returns {{ page: number, outgoing: number, incoming: number }}
 */
export function turnAt(seconds, curl = 0.8, unfold = 1.0, outgoing = 0.55) {
  const s = Math.max(0, seconds);
  const page = clamp(s / Math.max(0.001, curl));
  const outProgress = 1 - smooth(s / Math.max(0.001, outgoing));
  const incomingStart = curl * 0.78;
  const incoming = clamp((s - incomingStart) / Math.max(0.001, unfold));
  return {
    page,
    outgoing: outProgress,
    incoming
  };
}

/**
 * Computes the total duration (in seconds) of a complete spread transition.
 */
export function transitionDuration(curl = 0.8, unfold = 1.0) {
  return curl * 0.78 + unfold;
}

/**
 * Computes subtle vertical page-surface curvature near the central gutter so open
 * pages curve gently downward into the bound spine rather than meeting like flat boards.
 *
 * @param {number} distFromSpine - Absolute X distance from spine [0 .. pageWidth]
 * @param {number} pageWidth - Width of a single page
 * @returns {number} Vertical surface offset in world units (dips smoothly into spine)
 */
export function gutterDip(distFromSpine, pageWidth) {
  const u = clamp(distFromSpine / Math.max(0.001, pageWidth));
  // Smooth organic valley curving gently down (-0.095) into the spine, rising softly (+0.022) across mid-page
  const dip = -0.095 * Math.exp(-u * 6.2);
  const arch = 0.022 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (1 - u * 0.45);
  return dip + arch;
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  curlPoint,
  layerProgress,
  turnAt,
  transitionDuration,
  parallelLinkage,
  boxFoldKinematics,
  gutterDip,
  mechanicalEaseOut
} from '../src/math.js';

const near = (a, b, tol = 1e-4) =>
  assert.ok(Math.abs(a - b) < tol, `${a} != ${b} (tol ${tol})`);

test('right page begins flat on right and ends flat on left', () => {
  const start = curlPoint(1, 3.45, 0);
  const end = curlPoint(1, 3.45, 1);
  near(start[0], 3.45);
  near(start[1], 0);
  near(end[0], -3.45);
  near(end[1], 0);
});

test('spine remains fixed and curling leaf stays above page surface', () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const spine = curlPoint(0, 3.45, t);
    near(spine[0], 0);
    near(spine[1], 0);
    for (let j = 0; j <= 30; j++) {
      const pt = curlPoint(j / 30, 3.45, t);
      assert.ok(pt[1] > -1e-6, `Dipped below surface at t=${t}, u=${j / 30}: y=${pt[1]}`);
    }
  }
});

test('constant-arc-length curl conserves physical page width (with and without corner twist)', () => {
  for (const twist of [0, 0.25]) {
    for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      let length = 0;
      let prev = curlPoint(0, 3.45, t, 0, twist);
      for (let i = 1; i <= 400; i++) {
        const pt = curlPoint(i / 400, 3.45, t, 0, twist);
        length += Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
        prev = pt;
      }
      near(length, 3.45, 0.002);
    }
  }
});

test('page thickness normal offset stays uniform along curling leaf', () => {
  const halfT = 0.012;
  for (const t of [0.25, 0.5, 0.75]) {
    for (const u of [0, 0.5, 1]) {
      const top = curlPoint(u, 3.45, t, halfT);
      const bot = curlPoint(u, 3.45, t, -halfT);
      const dist = Math.hypot(top[0] - bot[0], top[1] - bot[1]);
      near(dist, halfT * 2, 1e-4);
    }
  }
});

test('outgoing collapses before incoming unfolds, with synchronized curl overlap', () => {
  assert.deepEqual(turnAt(0), { page: 0, outgoing: 1, incoming: 0 });
  const overlap = turnAt(0.7);
  assert.ok(overlap.page < 1 && overlap.incoming > 0 && overlap.outgoing === 0);
  const total = transitionDuration(0.8, 1.0);
  near(total, 1.624, 1e-5);
  assert.deepEqual(turnAt(total + 0.1), { page: 1, outgoing: 0, incoming: 1 });
});

test('layer fold progress is bounded and reversible', () => {
  near(layerProgress(0, 0.25, 0.5), 0);
  near(layerProgress(1, 0.25, 0.5), 1);
  near(layerProgress(0.5, 0.25, 0.5), 0.5);
});

test('parallel linkage and box fold flatten completely at t=0 and deploy to height at t=1', () => {
  const p0 = parallelLinkage(0, 0.22);
  const p1 = parallelLinkage(1, 0.22);
  near(p0.liftY, 0);
  near(p1.liftY, 0.22);
  near(p0.strutAngle, Math.PI / 2);
  near(p1.strutAngle, 0);

  const b0 = boxFoldKinematics(0, 0.22);
  const b1 = boxFoldKinematics(1, 0.22);
  near(b0.topY, 0);
  near(b1.topY, 0.22);
  near(b0.foldAngle, Math.PI / 2);
  near(b1.foldAngle, 0);
});

test('gutterDip dips smoothly at spine and levels off across the page', () => {
  const atSpine = gutterDip(0, 3.45);
  const atEdge = gutterDip(3.45, 3.45);
  assert.ok(atSpine < -0.04, 'Spine should dip gently into binding');
  assert.ok(Math.abs(atEdge) < 0.01, 'Outer page edge should rest nearly flat');
});

test('mechanicalEaseOut is bounded cleanly between 0 and 1', () => {
  near(mechanicalEaseOut(0), 0);
  near(mechanicalEaseOut(1), 1);
  for (let i = 0; i <= 50; i++) {
    const v = mechanicalEaseOut(i / 50);
    assert.ok(v >= 0 && v <= 1);
  }
});

// Starlight Marina GP — the harbour loop: builds the smooth centreline from the
// control points and answers every "where on the track is this?" question.
import { BOOST_GATES, CONTROL_POINTS, PUDDLES, TRACK_HALF_WIDTH, WET_SPOTS } from './config.js';

const SAMPLES_PER_SEGMENT = 64;

/** One Catmull-Rom step between p1 and p2, guided by p0 and p3. */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

function buildCentreline() {
  const points = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SEGMENT; k += 1) {
      points.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT));
    }
  }
  return points;
}

/**
 * The track: dense centreline samples, cumulative lengths, and the wet stretches,
 * boost gates and puddles resolved to distances along the lap.
 */
export function createTrack() {
  const points = buildCentreline();
  const count = points.length;
  const cum = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % count];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const length = cum[count];

  /** Distance along the lap of the sample nearest a world point. */
  function distanceNear(x, y) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < count; i += 1) {
      const dx = points[i][0] - x;
      const dy = points[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return cum[best];
  }

  const wetZones = WET_SPOTS.map((spot) => {
    const mid = distanceNear(spot.near[0], spot.near[1]);
    return { name: spot.name, start: mid - spot.halfLength, end: mid + spot.halfLength };
  });
  const gates = BOOST_GATES.map((gate) => ({ name: gate.near ? gate.name : 'Gate', s: distanceNear(gate.near[0], gate.near[1]) }));
  const puddles = PUDDLES.map((p) => {
    const s = distanceNear(p.near[0], p.near[1]);
    const idx = nearestIndex(p.near[0], p.near[1], 0).index;
    const px = points[idx][0];
    const py = points[idx][1];
    return { x: px, y: py, radius: p.radius, s };
  });

  /** Nearest centreline sample to (x, y), searching a window around `hint`. */
  function nearestIndex(x, y, hint) {
    const WINDOW = 60;
    let best = hint;
    let bestD = Infinity;
    for (let k = -WINDOW; k <= WINDOW; k += 1) {
      const i = (((hint + k) % count) + count) % count;
      const dx = points[i][0] - x;
      const dy = points[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return { index: best, distance: Math.sqrt(bestD) };
  }

  /** World position, heading and signed lateral offset at distance `s` along the lap. */
  function pointAt(s) {
    const wrapped = (((s % length) + length) % length);
    let lo = 0;
    let hi = count;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= wrapped) lo = mid;
      else hi = mid;
    }
    const a = points[lo];
    const b = points[(lo + 1) % count];
    const seg = cum[lo + 1] - cum[lo] || 1;
    const t = (wrapped - cum[lo]) / seg;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    return { x, y, angle: Math.atan2(b[1] - a[1], b[0] - a[0]), index: lo };
  }

  /** Signed lateral offset of (x, y) from the centreline at sample `index`. */
  function lateralAt(x, y, index) {
    const a = points[index];
    const b = points[(index + 1) % count];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    return ((x - a[0]) * (-ty) + (y - a[1]) * tx) / len;
  }

  function isWet(s) {
    const w = (((s % length) + length) % length);
    for (const zone of wetZones) {
      if (w >= zone.start && w <= zone.end) return zone;
      if (zone.start < 0 && w >= zone.start + length) return zone;
      if (zone.end > length && w <= zone.end - length) return zone;
    }
    return null;
  }

  function gateCrossed(prevS, nextS) {
    for (const gate of gates) {
      if (prevS < gate.s && nextS >= gate.s) return gate;
    }
    return null;
  }

  return {
    points,
    count,
    length,
    halfWidth: TRACK_HALF_WIDTH,
    wetZones,
    gates,
    puddles,
    nearestIndex,
    pointAt,
    lateralAt,
    isWet,
    gateCrossed,
    distanceNear,
  };
}

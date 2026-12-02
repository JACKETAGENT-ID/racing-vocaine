// Starlight Marina GP — shared constants for the night harbour circuit.
// One job: every number and name the other modules agree on.
export const WORLD = { width: 3100, height: 2200 };
export const TRACK_HALF_WIDTH = 85;
export const TOTAL_LAPS = 3;
export const COUNTDOWN_SECONDS = 3.2;
export const KMH_PER_PX = 0.36;

/** Closed centreline control points, clockwise, start line mid-seafront straight. */
export const CONTROL_POINTS = [
  [1700, 1790], [2250, 1690], [2560, 1440], [2630, 1040], [2520, 640],
  [2140, 470], [1640, 430], [1140, 470], [800, 570], [570, 770],
  [470, 1060], [400, 1410], [420, 1780], [1050, 1810],
];

/** Rain-slick stretches, named by the landmark nearest their middle. */
export const WET_SPOTS = [
  { near: [520, 900], name: 'Hairpin', halfLength: 190 },
  { near: [2140, 470], name: 'Lighthouse Bend', halfLength: 150 },
  { near: [400, 1410], name: 'Quay Corner', halfLength: 120 },
];

/** Neon boost gates, named by where they sit on the lap. */
export const BOOST_GATES = [
  { near: [2250, 1690], name: 'Seafront Gate' },
  { near: [2630, 1040], name: 'Ferry Gate' },
];

/** Tidal puddles that sit on the road and drag the car. */
export const PUDDLES = [
  { near: [1050, 1810], radius: 55 },
  { near: [2560, 1440], radius: 48 },
  { near: [1140, 470], radius: 50 },
];

export const PLAYER_CAR = {
  name: 'Neon Gull',
  driver: 'vocaine',
  color: '#8b5cf6',
  accent: '#e9d5ff',
  length: 46,
  width: 24,
};

export const RIVALS = [
  { name: 'Coral Comet', driver: 'Marina', color: '#ff5d8f', accent: '#ffd6e3', length: 44, width: 23, pace: 0.86, offset: -34 },
  { name: 'Harbour Hawk', driver: 'Ferry', color: '#ffb02e', accent: '#ffedbe', length: 50, width: 24, pace: 0.83, offset: 30 },
  { name: 'Tide Runner', driver: 'Beacon', color: '#2ee6a8', accent: '#c8ffe9', length: 42, width: 26, pace: 0.8, offset: 0 },
];

export const COLORS = {
  water: '#06182e',
  waterDeep: '#04101f',
  sand: '#3a2f22',
  land: '#0d1f16',
  asphalt: '#23262e',
  asphaltEdge: '#f5f0dc',
  kerbRed: '#e5484d',
  kerbWhite: '#f5f0dc',
  neonPink: '#ff5da2',
  neonCyan: '#37e6ff',
  neonAmber: '#ffb02e',
  neonGreen: '#2ee6a8',
  hudPanel: 'rgba(6, 12, 24, 0.78)',
  hudText: '#f2f6ff',
  hudDim: '#9fb4d8',
};

/** Small deterministic generator so rival wobble and rain are the same every run. */
export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

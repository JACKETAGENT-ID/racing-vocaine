// Starlight Marina GP — everything on screen: the night harbour, the neon
// circuit, the cars with their headlights, the rain, and the HUD.
import { COLORS, KMH_PER_PX, TOTAL_LAPS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const MINIMAP = { x: 0, y: 0, w: 210, h: 150 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function drawNeonText(ctx, text, x, y, size, color, align = 'center') {
  ctx.save();
  ctx.font = `700 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 4;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The harbour itself: sea, beach, marina basin, docks and moored boats. */
function drawHarbour(ctx, view, time) {
  const { x0, y0, x1, y1 } = view;
  ctx.fillStyle = COLORS.waterDeep;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Open sea south of the seafront straight, with slow moon glitter.
  ctx.fillStyle = COLORS.water;
  ctx.fillRect(x0, 1920, x1 - x0, y1 - 1920);
  ctx.fillStyle = COLORS.sand;
  ctx.fillRect(x0, 1870, x1 - x0, 50);
  ctx.save();
  ctx.fillStyle = 'rgba(180, 220, 255, 0.25)';
  for (let i = 0; i < 40; i += 1) {
    const gx = ((i * 173 + Math.floor(time * 12)) % 3000) + 40;
    const gy = 1940 + ((i * 97) % 220);
    ctx.fillRect(gx, gy, 26, 2);
  }
  ctx.restore();
  // Marina basin north of the top straight, with finger docks and boats.
  ctx.fillStyle = COLORS.water;
  ctx.fillRect(880, 60, 1280, 300);
  ctx.fillStyle = '#1b2f24';
  ctx.fillRect(880, 360, 1280, 26);
  ctx.fillStyle = '#5a4632';
  for (let d = 0; d < 6; d += 1) {
    ctx.fillRect(940 + d * 200, 120, 12, 220);
  }
  for (let d = 0; d < 6; d += 1) {
    for (let b = 0; b < 2; b += 1) {
      const bx = 960 + d * 200;
      const by = 150 + b * 130;
      ctx.fillStyle = ['#d8e6f2', '#f2d8a0', '#c9d8c5'][((d + b) % 3)];
      ctx.beginPath();
      ctx.ellipse(bx, by, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22303a';
      ctx.fillRect(bx - 3, by - 26, 6, 26);
    }
  }
  // Ferry terminal on the east quay.
  ctx.fillStyle = '#2a2f3a';
  ctx.fillRect(2740, 820, 220, 170);
  ctx.fillStyle = COLORS.neonCyan;
  ctx.fillRect(2740, 820, 220, 10);
  drawNeonText(ctx, 'FERRY', 2850, 880, 30, COLORS.neonCyan);
  drawNeonText(ctx, 'TERMINAL', 2850, 916, 20, COLORS.neonCyan);
  ctx.fillStyle = '#ffd76a';
  for (let w = 0; w < 4; w += 1) ctx.fillRect(2770 + w * 48, 940, 26, 30);
  // Lighthouse on the north-east headland, beam sweeping the dark.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(2540, 420);
  ctx.lineTo(2560, 300);
  ctx.lineTo(2590, 300);
  ctx.lineTo(2610, 420);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e5484d';
  ctx.fillRect(2552, 340, 46, 26);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(2575, 288, 14, 0, Math.PI * 2);
  ctx.fill();
  const beam = time * 0.5;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(2575, 288);
  ctx.lineTo(2575 + Math.cos(beam) * 700, 288 + Math.sin(beam) * 700);
  ctx.lineTo(2575 + Math.cos(beam + 0.22) * 700, 288 + Math.sin(beam + 0.22) * 700);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawNeonText(ctx, 'LIGHTHOUSE', 2575, 452, 18, '#ffe9a8');
  // Neon street signs along the circuit.
  drawNeonText(ctx, 'STARLIGHT', 1180, 1560, 34, COLORS.neonPink);
  drawNeonText(ctx, 'MARINA GP', 1180, 1600, 24, COLORS.neonCyan);
  drawNeonText(ctx, 'PIER 9', 2380, 1240, 26, COLORS.neonAmber);
  drawNeonText(ctx, 'NIGHT MARKET', 700, 1300, 22, COLORS.neonGreen);
}

/** The circuit: asphalt, kerbs, centre dashes, puddles, boost gates, start line. */
function drawTrack(ctx, track, time) {
  const pts = track.points;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Kerb glow outside the asphalt.
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.strokeStyle = '#3a2f22';
  ctx.lineWidth = track.halfWidth * 2 + 26;
  ctx.stroke();
  // Asphalt.
  ctx.strokeStyle = COLORS.asphalt;
  ctx.lineWidth = track.halfWidth * 2;
  ctx.stroke();
  // Edge lines.
  ctx.strokeStyle = 'rgba(245, 240, 220, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = COLORS.asphalt;
  ctx.lineWidth = track.halfWidth * 2 - 10;
  ctx.stroke();
  // Centre dashes.
  ctx.strokeStyle = 'rgba(245, 240, 220, 0.55)';
  ctx.lineWidth = 5;
  ctx.setLineDash([34, 46]);
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // Red-white kerbs hugging the road edges through the wet stretches.
  for (const zone of track.wetZones) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = side < 0 ? COLORS.kerbRed : COLORS.kerbWhite;
      ctx.lineWidth = 9;
      ctx.setLineDash([30, 30]);
      ctx.beginPath();
      const startIdx = track.pointAt(zone.start).index;
      const endIdx = track.pointAt(zone.end).index;
      let i = startIdx;
      let first = true;
      for (;;) {
        const p = track.points[i];
        const q = track.points[(i + 1) % track.count];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const nx = (-(q[1] - p[1]) / len) * side * (track.halfWidth + 4);
        const ny = ((q[0] - p[0]) / len) * side * (track.halfWidth + 4);
        if (first) {
          ctx.moveTo(p[0] + nx, p[1] + ny);
          first = false;
        } else {
          ctx.lineTo(p[0] + nx, p[1] + ny);
        }
        if (i === endIdx) break;
        i = (i + 1) % track.count;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Tidal puddles: dark mirrors on the road.
  for (const p of track.puddles) {
    ctx.save();
    ctx.fillStyle = 'rgba(120, 180, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 230, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 0.7, p.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Neon boost gates: glowing arches across the road.
  for (const gate of track.gates) {
    const spot = track.pointAt(gate.s);
    const pulse = 0.6 + 0.4 * Math.sin(time * 4);
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate(spot.angle);
    ctx.strokeStyle = COLORS.neonCyan;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 7;
    ctx.shadowColor = COLORS.neonCyan;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(-track.halfWidth, -8);
    ctx.lineTo(-track.halfWidth, -58);
    ctx.lineTo(track.halfWidth, -58);
    ctx.lineTo(track.halfWidth, -8);
    ctx.stroke();
    ctx.restore();
  }
  // Start / finish line: checkers across the seafront straight.
  const line = track.pointAt(0);
  ctx.save();
  ctx.translate(line.x, line.y);
  ctx.rotate(line.angle);
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 12; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f0dc' : '#14161c';
      ctx.fillRect(-track.halfWidth + c * (track.halfWidth * 2 / 12), r * 9 - 9, track.halfWidth * 2 / 12, 9);
    }
  }
  ctx.restore();
}

/** One car, drawn from above: body, stripe, cockpit, headlight beams, spray. */
function drawCar(ctx, car, time) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Headlight beams.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(car.length / 2, -car.width / 2 + 4);
  ctx.lineTo(car.length / 2 + 150, -34);
  ctx.lineTo(car.length / 2 + 150, 34);
  ctx.lineTo(car.length / 2, car.width / 2 - 4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, -car.length / 2 + 3, -car.width / 2 + 4, car.length, car.width, 8);
  ctx.fill();
  // Body.
  ctx.fillStyle = car.color;
  roundRect(ctx, -car.length / 2, -car.width / 2, car.length, car.width, 8);
  ctx.fill();
  ctx.fillStyle = car.accent;
  ctx.fillRect(-car.length / 2 + 6, -3, car.length - 12, 6);
  // Cockpit and spoiler.
  ctx.fillStyle = '#101623';
  roundRect(ctx, -4, -car.width / 2 + 5, 14, car.width - 10, 4);
  ctx.fill();
  ctx.fillStyle = car.accent;
  ctx.fillRect(-car.length / 2 - 2, -car.width / 2 - 2, 5, car.width + 4);
  // Headlights and tail lights.
  ctx.fillStyle = '#fff6c8';
  ctx.fillRect(car.length / 2 - 2, -car.width / 2 + 3, 3, 6);
  ctx.fillRect(car.length / 2 - 2, car.width / 2 - 9, 3, 6);
  ctx.fillStyle = '#ff3b30';
  ctx.fillRect(-car.length / 2 - 1, -car.width / 2 + 3, 3, 6);
  ctx.fillRect(-car.length / 2 - 1, car.width / 2 - 9, 3, 6);
  ctx.restore();
  // Rain spray behind a sliding car.
  if (car.sliding) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#bcd8ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const a = car.angle + Math.PI + (i - 2) * 0.22;
      ctx.beginPath();
      ctx.moveTo(car.x - Math.cos(car.angle) * car.length / 2, car.y - Math.sin(car.angle) * car.length / 2);
      ctx.lineTo(car.x + Math.cos(a) * (30 + i * 9), car.y + Math.sin(a) * (30 + i * 9));
      ctx.stroke();
    }
    ctx.restore();
  }
  void time;
}

/** Rain streaks in screen space, plus a wet sheen over the road. */
function drawRain(ctx, w, h, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(170, 200, 255, 0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 110; i += 1) {
    const seed = i * 7919;
    const x = (seed % 1300 + time * 340) % (w + 40) - 20;
    const y = (seed % 900 + time * 900) % (h + 40) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, race, w, h) {
  const player = race.player;
  const kmh = Math.round(player.speed * KMH_PER_PX);
  ctx.save();
  // Top bar: lap, speed, time, position.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 16, 14, w - 32, 64, 12);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(race.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 34, 38);
  ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${kmh}`, w / 2 - 24, 36);
  ctx.font = '400 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('km/h', w / 2 + 34, 40);
  ctx.textAlign = 'right';
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(formatTime(race.raceTime), w - 34, 32);
  ctx.font = '400 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`BEST ${formatTime(race.bestLap)}`, w - 34, 58);
  // Position badge.
  const place = playerPositionText(race);
  ctx.fillStyle = COLORS.neonPink;
  ctx.beginPath();
  ctx.arc(34, 108, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(place, 34, 109);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '400 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('POSITION', 68, 108);
  // Wet / boost / puddle warnings.
  if (race.message && race.messageTimer > 0) {
    ctx.fillStyle = 'rgba(6, 12, 24, 0.8)';
    const tw = ctx.measureText(race.message).width + 36;
    roundRect(ctx, w / 2 - tw / 2, 96, tw, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(race.message, w / 2, 115);
  }
  if (race.player.boostTimer > 0) {
    ctx.fillStyle = COLORS.neonCyan;
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEON BOOST', w / 2, 152);
  }
  // Minimap.
  drawMinimap(ctx, race, w, h);
  ctx.restore();
}

function playerPositionText(race) {
  const mine = (race.player.lap - 1) * race.track.length + race.player.lapDistance;
  let place = 1;
  for (const rival of race.rivals) {
    const theirs = (rival.lap - 1) * race.track.length + rival.lapDistance;
    if (theirs > mine) place += 1;
  }
  return `${place}${place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'}`;
}

function drawMinimap(ctx, race, w, h) {
  const mw = MINIMAP.w;
  const mh = MINIMAP.h;
  const mx = w - mw - 16;
  const my = h - mh - 16;
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, mx, my, mw, mh, 10);
  ctx.fill();
  const sx = mw / 3100;
  const sy = mh / 2200;
  ctx.save();
  ctx.translate(mx, my);
  ctx.strokeStyle = 'rgba(245, 240, 220, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  race.track.points.forEach((p, i) => {
    const X = p[0] * sx;
    const Y = p[1] * sy;
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  });
  ctx.closePath();
  ctx.stroke();
  for (const rival of race.rivals) {
    ctx.fillStyle = rival.color;
    ctx.beginPath();
    ctx.arc(rival.x * sx, rival.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(race.player.x * sx, race.player.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = race.player.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(race.player.x * sx, race.player.y * sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STARLIGHT MARINA', mx + 10, my + 14);
}

function drawTitle(ctx, w, h, time) {
  ctx.fillStyle = 'rgba(4, 10, 20, 0.72)';
  ctx.fillRect(0, 0, w, h);
  drawNeonText(ctx, 'STARLIGHT', w / 2, h / 2 - 118, 64, COLORS.neonPink);
  drawNeonText(ctx, 'MARINA GP', w / 2, h / 2 - 52, 64, COLORS.neonCyan);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A night race through the neon harbour — 3 laps, rain-slick corners,', w / 2, h / 2 + 8);
  ctx.fillText('neon boost gates and tidal puddles. Beat the three harbour rivals.', w / 2, h / 2 + 36);
  const pulse = 0.65 + 0.35 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press ENTER or click to race', w / 2, h / 2 + 92);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Arrows / WASD to drive  •  P pause  •  R restart  •  M sound', w / 2, h / 2 + 128);
}

function drawCountdown(ctx, race, w, h) {
  const n = Math.ceil(race.countdown);
  ctx.fillStyle = 'rgba(4, 10, 20, 0.35)';
  ctx.fillRect(0, 0, w, h);
  drawNeonText(ctx, n > 0 ? String(n) : 'GO', w / 2, h / 2 - 20, 120, n > 0 ? '#ffd76a' : COLORS.neonGreen);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Hold UP to launch — brake early for the hairpin', w / 2, h / 2 + 70);
}

function drawResults(ctx, race, w, h) {
  ctx.fillStyle = 'rgba(4, 10, 20, 0.78)';
  ctx.fillRect(0, 0, w, h);
  const r = race.results;
  drawNeonText(ctx, r.playerPlace === 1 ? 'YOU WIN THE MARINA' : `FINISH — ${r.playerPlace}${r.playerPlace === 2 ? 'nd' : r.playerPlace === 3 ? 'rd' : 'th'} PLACE`, w / 2, 120, 44, r.playerPlace === 1 ? COLORS.neonGreen : COLORS.neonPink);
  ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.textAlign = 'center';
  ctx.fillText(`Total ${formatTime(r.totalTime)}   •   Best lap ${formatTime(r.bestLap)}`, w / 2, 168);
  let y = 224;
  ctx.textAlign = 'left';
  r.order.forEach((entry, i) => {
    ctx.fillStyle = entry.me ? COLORS.neonPink : COLORS.hudText;
    ctx.font = entry.me ? '700 22px "Trebuchet MS", Verdana, sans-serif' : '400 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${i + 1}.  ${entry.name}  —  ${entry.driver}`, w / 2 - 260, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatTime(entry.time), w / 2 + 260, y);
    ctx.textAlign = 'left';
    y += 40;
  });
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press R to race again', w / 2, y + 30);
}

function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(4, 10, 20, 0.6)';
  ctx.fillRect(0, 0, w, h);
  drawNeonText(ctx, 'PAUSED', w / 2, h / 2, 56, COLORS.neonCyan);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P to resume  •  R to restart', w / 2, h / 2 + 56);
}

/** Create the renderer for a canvas: it paints the race from the player's view. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 1280;
  let height = 720;
  let scale = 1;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(1.15, Math.max(0.7, width / 1280));
  }

  function draw(race, screen, time) {
    resize();
    const player = race.player;
    ctx.fillStyle = COLORS.waterDeep;
    ctx.fillRect(0, 0, width, height);
    const camX = player.x - width / 2 / scale;
    const camY = player.y - height / 2 / scale;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-camX, -camY);
    const view = { x0: camX - 60, y0: camY - 60, x1: camX + width / scale + 60, y1: camY + height / scale + 60 };
    drawHarbour(ctx, view, time);
    drawTrack(ctx, race.track, time);
    for (const rival of race.rivals) drawCar(ctx, rival, time);
    drawCar(ctx, player, time);
    ctx.restore();
    drawRain(ctx, width, height, time);
    drawHud(ctx, race, width, height);
    if (screen === SCREEN_TITLE) drawTitle(ctx, width, height, time);
    else if (screen === SCREEN_COUNTDOWN) drawCountdown(ctx, race, width, height);
    else if (screen === SCREEN_OVER) drawResults(ctx, race, width, height);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx, width, height);
  }

  return { draw, resize };
}

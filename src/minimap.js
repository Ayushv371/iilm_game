import { BUILDINGS, CAMPUS_BOUNDS, FAST_TRAVEL } from './campusData.js';

function worldToMap(x, z, w, h, pad = 18) {
  const bw = CAMPUS_BOUNDS.maxX - CAMPUS_BOUNDS.minX;
  const bd = CAMPUS_BOUNDS.maxZ - CAMPUS_BOUNDS.minZ;
  const nx = (x - CAMPUS_BOUNDS.minX) / bw;
  const nz = (z - CAMPUS_BOUNDS.minZ) / bd;
  return {
    x: pad + nx * (w - pad * 2),
    y: pad + nz * (h - pad * 2),
  };
}

export function drawMinimap(canvas, player, yaw, activeQuest, currentScene) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Soft green campus base
  ctx.fillStyle = '#6da659';
  ctx.fillRect(0, 0, w, h);

  if (currentScene !== 'campus') {
    ctx.fillStyle = '#e8e4dc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4f8a58';
    ctx.fillRect(w / 2 - 12, 18, 24, h - 36);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 10.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(currentScene.toUpperCase(), w / 2, 26);

    // Draw player inside room
    const px = w / 2 + player.x * 4;
    const py = h / 2 + player.z * 4;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Zoomed around player
  const scale = 1.45;
  ctx.save();
  ctx.translate(w / 2, h / 2);

  const tx = (wx) => (wx - player.x) * scale;
  const tz = (wz) => (wz - player.z) * scale;

  // Main spine road
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(tx(-8), tz(-106), 8 * scale, 212 * scale);
  // Faculty east-west road
  ctx.fillStyle = '#64748b';
  ctx.fillRect(tx(-16), tz(82.5), 68 * scale, 7 * scale);
  // Foundation -> Hostel path
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(tx(-14), tz(9), 72 * scale, 6 * scale);
  // Football ground (in front of Hanuman Temple)
  ctx.fillStyle = '#539140';
  ctx.fillRect(tx(22), tz(-67), 44 * scale, 26 * scale);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(tx(22), tz(-67), 44 * scale, 26 * scale);

  // Buildings
  BUILDINGS.forEach((b) => {
    ctx.fillStyle = '#9c4332';
    ctx.fillRect(tx(b.x - b.w / 2), tz(b.z - b.d / 2), b.w * scale, b.d * scale);
    ctx.strokeStyle = '#5c2419';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx(b.x - b.w / 2), tz(b.z - b.d / 2), b.w * scale, b.d * scale);
  });

  // Chessboard
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(tx(3), tz(31), 10 * scale, 10 * scale);

  // Temples
  [[24, -28], [10, -56], [8, 22]].forEach(([x, z]) => {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(tx(x), tz(z), 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Active quest beacon
  if (activeQuest && activeQuest.target && activeQuest.target.scene === 'campus') {
    const qx = tx(activeQuest.target.x);
    const qz = tz(activeQuest.target.z);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.beginPath();
    ctx.arc(qx, qz, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(qx, qz, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player directional arrow
  ctx.save();
  ctx.rotate(-yaw);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 4);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawFullMap(canvas, player, activeQuest) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Lush background
  ctx.fillStyle = '#cfe4bf';
  ctx.fillRect(0, 0, w, h);

  // Grid subtle lines
  ctx.strokeStyle = 'rgba(30,60,30,0.06)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 45) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }

  // Draw roads
  const r1 = worldToMap(-4, -106, w, h);
  const r2 = worldToMap(-4, 108, w, h);
  ctx.strokeStyle = '#cfc7bc';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(r1.x, r1.y);
  ctx.lineTo(r2.x, r2.y);
  ctx.stroke();

  const f1 = worldToMap(-16, 86, w, h);
  const f2 = worldToMap(52, 86, w, h);
  ctx.strokeStyle = '#7b8794';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(f1.x, f1.y);
  ctx.lineTo(f2.x, f2.y);
  ctx.stroke();

  // Football field (in front of Hanuman Temple)
  const fp1 = worldToMap(22, -67, w, h);
  const fp2 = worldToMap(66, -41, w, h);
  ctx.fillStyle = '#6da659';
  ctx.fillRect(fp1.x, fp1.y, fp2.x - fp1.x, fp2.y - fp1.y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(fp1.x, fp1.y, fp2.x - fp1.x, fp2.y - fp1.y);

  // Buildings
  BUILDINGS.forEach((b) => {
    const p1 = worldToMap(b.x - b.w / 2, b.z - b.d / 2, w, h);
    const p2 = worldToMap(b.x + b.w / 2, b.z + b.d / 2, w, h);
    ctx.fillStyle = '#a34836';
    ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    ctx.strokeStyle = '#6e281d';
    ctx.lineWidth = 2;
    ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.short, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 + 4);
  });

  // Fast travel clickable dots
  const hitTargets = [];
  FAST_TRAVEL.forEach((pt) => {
    const p = worldToMap(pt.x, pt.z, w, h);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#1e2430';
    ctx.font = '700 10.5px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(pt.name, p.x + 10, p.y + 4);

    hitTargets.push({ ...pt, mx: p.x, my: p.y, r: 16 });
  });

  // Active quest ring
  if (activeQuest && activeQuest.target && activeQuest.target.scene === 'campus') {
    const qp = worldToMap(activeQuest.target.x, activeQuest.target.z, w, h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(qp.x, qp.y, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Player position
  const pp = worldToMap(player.x, player.z, w, h);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(pp.x, pp.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  return hitTargets;
}

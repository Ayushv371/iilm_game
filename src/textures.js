import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createBrickTexture(baseHex = '#9e4735', mortarHex = '#c9bdb0', repeatX = 4, repeatY = 2) {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 256);

  const rows = 8;
  const cols = 8;
  const bw = 512 / cols;
  const bh = 256 / rows;
  const base = new THREE.Color(baseHex);

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= cols; col++) {
      const shade = (Math.random() - 0.5) * 0.14;
      const colObj = base.clone().offsetHSL((Math.random() - 0.5) * 0.015, 0, shade);
      ctx.fillStyle = `#${colObj.getHexString()}`;
      const x = col * bw + offset + 3;
      const y = r * bh + 3;
      ctx.fillRect(x, y, bw - 6, bh - 6);

      // Subtle brick speckle
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y + bh - 11, bw - 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPaverTexture(repeatX = 6, repeatY = 6) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a89f96';
  ctx.fillRect(0, 0, 256, 256);

  const w = 32;
  const h = 32;
  for (let y = 0; y < 256; y += h) {
    const off = (y / h) % 2 === 0 ? 0 : w / 2;
    for (let x = -w; x < 256; x += w) {
      const tone = 166 + Math.floor((Math.random() - 0.5) * 28);
      const warm = Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${tone + warm}, ${tone + 4}, ${tone - 4})`;
      ctx.fillRect(x + off + 2, y + 2, w - 4, h - 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture(repeatX = 16, repeatY = 16, base = '#5d9348') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 4;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,180,82,0.22)' : 'rgba(54,96,38,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFootballFieldTexture() {
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6da04f';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle mowed stripes
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect((512 / 10) * i, 0, 512 / 10, 320);
  }

  // Natural worn dusty patches (matches photo!)
  for (let i = 0; i < 45; i++) {
    const x = 60 + Math.random() * 392;
    const y = 30 + Math.random() * 260;
    const rx = 18 + Math.random() * 42;
    const ry = 10 + Math.random() * 24;
    ctx.fillStyle = 'rgba(182, 168, 128, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pitch white markings
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 280);
  ctx.beginPath();
  ctx.moveTo(256, 20);
  ctx.lineTo(256, 300);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 160, 42, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes
  ctx.strokeRect(20, 90, 68, 140);
  ctx.strokeRect(424, 90, 68, 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChessboardTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const s = 512 / 8;
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f0ede6' : '#353a42';
      ctx.fillRect(col * s, r * s, s, s);
    }
  }
  ctx.strokeStyle = '#6c727c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 504);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(text, bg = '#8b1e1b', fg = '#ffffff', sub = '') {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = sub ? '800 42px Inter, Arial, sans-serif' : '800 48px Inter, Arial, sans-serif';
  ctx.fillText(text, 256, sub ? 50 : 66);

  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 22px Inter, Arial, sans-serif';
    ctx.fillText(sub, 256, 92);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createUniversityGateTexture() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 1024, 256);
  gradient.addColorStop(0, '#7b1717');
  gradient.addColorStop(0.5, '#9c2525');
  gradient.addColorStop(1, '#7b1717');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#f4c96b';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 48px Georgia, Times New Roman, serif';
  ctx.fillText('WELCOME TO', 512, 62);

  ctx.fillStyle = '#f8f0d7';
  ctx.font = '900 82px Georgia, Times New Roman, serif';
  ctx.fillText('IILM UNIVERSITY', 512, 145);

  ctx.fillStyle = '#f4c96b';
  ctx.font = '700 34px Georgia, Times New Roman, serif';
  ctx.fillText('GREATER NOIDA', 512, 215);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createWindowTexture(cols = 2, rows = 2, frame = '#e8e4dc') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, 128, 128);

  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#7eb4d6');
  grad.addColorStop(0.5, '#4c7ea1');
  grad.addColorStop(1, '#2b4d68');

  const pad = 8;
  const cw = (128 - pad * (cols + 1)) / cols;
  const ch = (128 - pad * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = pad + col * (cw + pad);
      const y = pad + r * (ch + pad);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + cw * 0.65, y);
      ctx.lineTo(x, y + ch * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBannerTexture(label, bg = '#1e4a7a') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.fillStyle = '#ffd166';
  ctx.font = '800 30px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IILM', 128, 92);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px Inter, Arial, sans-serif';
  ctx.fillText(label, 128, 142);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 16px Inter, Arial, sans-serif';
  ctx.fillText('GREATER NOIDA', 128, 186);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEmblemTexture() {
  const c = makeCanvas(256, 192);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d4cec2';
  ctx.fillRect(0, 0, 256, 192);

  // Classical portico icon + IILM lettering (matches Gate 3 photo!)
  ctx.strokeStyle = '#332f2c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(48, 72);
  ctx.lineTo(128, 30);
  ctx.lineTo(208, 72);
  ctx.closePath();
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#332f2c';
    ctx.fillRect(72 + i * 32, 78, 12, 46);
  }
  ctx.fillRect(58, 126, 140, 10);

  ctx.fillStyle = '#8b1e1b';
  ctx.font = '900 34px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IILM', 128, 170);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createInteriorTileTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9d3c8';
  ctx.fillRect(0, 0, 256, 256);
  const s = 64;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#ede9e0' : '#dfd9ce';
      ctx.fillRect(col * s + 2, r * s + 2, s - 4, s - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMessMenuTexture() {
  const c = makeCanvas(1024, 576);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, 1024, 576);

  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 1004, 556);

  ctx.fillStyle = '#ffd166';
  ctx.font = '800 36px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAFETERIA / MESS — WEEKLY MENU', 512, 62);

  // Header row
  const cols = [44, 185, 420, 665, 845];
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(30, 84, 964, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px Inter, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DAY', cols[0], 112);
  ctx.fillText('BREAKFAST', cols[1], 112);
  ctx.fillText('LUNCH', cols[2], 112);
  ctx.fillText('SNACKS', cols[3], 112);
  ctx.fillText('DINNER', cols[4], 112);

  const days = [
    ['MON', 'Aloo Paratha, Curd', 'Rajma Chawal, Roti', 'Samosa & Chai', 'Paneer Butter, Dal'],
    ['TUE', 'Poha, Jalebi, Tea', 'Chole, Pulao, Raita', 'Bread Pakora', 'Mix Veg, Dal Fry'],
    ['WED', 'Idli, Sambar, Chutney', 'Kadhi Pakora, Rice', 'Veg Puff & Coffee', 'Kadhai Paneer'],
    ['THU', 'Puri Bhaji, Tea', 'Dal Makhani, Jeera', 'Maggi & Chai', 'Aloo Gobhi, Dal'],
    ['FRI', 'Masala Dosa, Sambar', 'Veg Biryani, Raita', 'Spring Roll', 'Matar Paneer'],
    ['SAT', 'Chole Bhature, Lassi', 'Khichdi, Papad, Curd', 'Sandwich & Tea', 'Malai Kofta'],
    ['SUN', 'Pancakes, Bread Jam', 'Special Thali', 'Momos & Chai', 'Veg Pulao, Kheer'],
  ];

  days.forEach((row, i) => {
    const y = 166 + i * 58;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(30, y - 28, 964, 48);
    }
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 18px Inter, Arial, sans-serif';
    ctx.fillText(row[0], cols[0], y);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 16px Inter, Arial, sans-serif';
    ctx.fillText(row[1], cols[1], y);
    ctx.fillText(row[2], cols[2], y);
    ctx.fillText(row[3], cols[3], y);
    ctx.fillText(row[4], cols[4], y);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

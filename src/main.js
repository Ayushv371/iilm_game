import * as THREE from 'three';
import './style.css';
import { buildCampusScene } from './campusBuilder.js';
import { buildBuildingInterior } from './interiors.js';
import { createCharacterMesh, PLAYER_AVATARS } from './characters.js';
import { BUILDINGS, CAMPUS_BOUNDS, ZONES } from './campusData.js';
import { drawMinimap, drawFullMap } from './minimap.js';
import { createChessController } from './chessUI.js';
import { sound } from './audio.js';
import { inject } from '@vercel/analytics';

// Initialize Vercel Analytics
inject();

// ===== DOM ELEMENTS =====
const canvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const playerNameInput = document.getElementById('player-name');
const playerNameDisplay = document.getElementById('player-name-display');
const avatarCards = [...document.querySelectorAll('.avatar-card')];
const hud = document.getElementById('hud');
const fadeOverlay = document.getElementById('fade-overlay');
const questTitleEl = document.getElementById('quest-title');
const questDescEl = document.getElementById('quest-desc');
const locationPill = document.getElementById('location-pill');
const zoneSubHint = document.getElementById('zone-sub-hint');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel = document.getElementById('interact-label');
const dialogueBox = document.getElementById('dialogue-box');
const dialogueSpeaker = document.getElementById('dialogue-speaker');
const dialogueText = document.getElementById('dialogue-text');
const dialogueCloseBtn = document.getElementById('dialogue-close-btn');
const toastEl = document.getElementById('toast');
const minimapCanvas = document.getElementById('minimap');
const mapModal = document.getElementById('map-modal');
const fullmapCanvas = document.getElementById('fullmap');
const floorSwitcher = document.getElementById('floor-switcher');

// Buttons
const btnMap = document.getElementById('btn-map');
const closeMapBtn = document.getElementById('close-map-btn');
const btnMute = document.getElementById('btn-mute');
const muteLabel = document.getElementById('mute-label');
const btnLock = document.getElementById('btn-lock');
const lockLabel = document.getElementById('lock-label');
const btnCam = document.getElementById('btn-cam');
const camLabel = document.getElementById('cam-label');
const btnFull = document.getElementById('btn-full');
const btnDevice = document.getElementById('btn-device');
const deviceLabel = document.getElementById('device-label');

// Device picker & mobile touch controls
const pickDesktop = document.getElementById('pick-desktop');
const pickMobile = document.getElementById('pick-mobile');
const controlsDesktop = document.getElementById('controls-desktop');
const controlsMobile = document.getElementById('controls-mobile');
const touchControls = document.getElementById('touch-controls');
const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');
const touchInteract = document.getElementById('touch-interact');
const touchRun = document.getElementById('touch-run');
const touchJump = document.getElementById('touch-jump');

// Auto-detect touch/narrow screen as initial selection
let started = false;
let isMobileMode =
  window.matchMedia?.('(pointer: coarse)').matches ||
  window.innerWidth <= 820;

function applyDeviceMode(mobile) {
  isMobileMode = mobile;
  pickDesktop.classList.toggle('active', !mobile);
  pickMobile.classList.toggle('active', mobile);
  controlsDesktop.classList.toggle('hidden', mobile);
  controlsMobile.classList.toggle('hidden', !mobile);
  document.body.classList.toggle('is-mobile', mobile);
  touchControls.classList.toggle('hidden', !mobile || !started);
  deviceLabel.textContent = mobile ? 'Touch: On' : 'Touch: Off';
}
applyDeviceMode(isMobileMode);

pickDesktop.addEventListener('click', () => applyDeviceMode(false));
pickMobile.addEventListener('click', () => applyDeviceMode(true));

let selectedAvatar = PLAYER_AVATARS[0];
let customPlayerName = false;
playerNameInput.addEventListener('input', () => {
  customPlayerName = true;
  playerNameInput.setCustomValidity('');
});

avatarCards.forEach((button) => {
  button.addEventListener('click', () => {
    const avatar = PLAYER_AVATARS.find((candidate) => candidate.id === button.dataset.avatarId);
    if (!avatar) throw new Error(`Unknown avatar: ${button.dataset.avatarId}`);
    selectedAvatar = avatar;
    avatarCards.forEach((card) => {
      const isSelected = card === button;
      card.classList.toggle('active', isSelected);
      card.setAttribute('aria-pressed', String(isSelected));
    });
    if (!customPlayerName) playerNameInput.value = avatar.name;
  });
});

// Blur HUD buttons after click so Spacebar never accidentally activates a button!
[btnMap, closeMapBtn, btnMute, btnLock, btnCam, btnFull, btnDevice].forEach((b) => {
  b?.addEventListener('mouseup', () => b.blur());
});

// ===== RENDERER & CAMERA =====
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 420);

// ===== BUILD CAMPUS & DYNAMIC INTERIOR CACHE =====
const campus = buildCampusScene();
const interiorCache = {}; // key: `${buildingId}_${floorIdx}`
let activeWorld = campus;
let currentSceneKey = 'campus';
let activeBuilding = null;
let activeFloorIdx = 0;
let drivingThar = false;
let tharSpeed = 0;
let drivingMotorbike = false;
let bikeSpeed = 0;

function getOrBuildInterior(building, floorIdx) {
  const key = `${building.id}_${floorIdx}`;
  if (!interiorCache[key]) {
    interiorCache[key] = buildBuildingInterior(building, floorIdx);
  }
  return interiorCache[key];
}

// ===== PLAYER =====
let playerMesh = createCharacterMesh({
  ...PLAYER_AVATARS[0],
  name: PLAYER_AVATARS[0].name,
  hasBackpack: true,
});
campus.scene.add(playerMesh.root);

const player = {
  x: -16,
  y: 0,
  z: 103,
  vy: 0,
  facing: Math.PI,
  grounded: true,
  radius: 0.55,
};

function applySelectedAvatar() {
  const name = playerNameInput.value.trim();
  if (!name) {
    playerNameInput.setCustomValidity('Enter a name for your character to continue.');
    playerNameInput.reportValidity();
    return false;
  }

  const nextPlayerMesh = createCharacterMesh({
    ...selectedAvatar,
    name,
    hasBackpack: true,
  });
  campus.scene.remove(playerMesh.root);
  playerMesh = nextPlayerMesh;
  campus.scene.add(playerMesh.root);
  playerNameDisplay.textContent = `You are ${name}`;
  return true;
}

// ===== OUTDOOR NPCs & ROAMING STUDENTS =====
const npcDefs = [
  {
    id: 'guard_ramesh',
    name: 'Guard Ramesh',
    hairStyle: 'short',
    bodyShape: 'broad',
    x: -13,
    z: 91,
    shirt: '#2563eb',
    pants: '#1e3a8a',
    lines:
      'Welcome to IILM University Greater Noida! You can enter every single building on campus — just walk up to any glowing door and press [E].',
  },
  {
    id: 'ms_priya',
    name: 'Ms. Priya (Admissions)',
    hairStyle: 'long',
    bodyShape: 'slim',
    x: -18,
    z: 82.2,
    shirt: '#be185d',
    pants: '#334155',
    lines:
      'Welcome to the Admission Block! Step inside anytime to check the ground-floor reception, or roam north to explore the Library, Giant Chess, Cafeterias, and Football Ground in front of Hanuman Temple.',
  },
  {
    id: 'kabir_cafe',
    name: 'Kabir (Cafeteria/Mess)',
    hairStyle: 'curly',
    x: -5,
    z: -24,
    shirt: '#d97706',
    pants: '#1f2937',
    lines:
      'Hot masala chai served fresh! Step inside Cafeteria/Mess to check the full Mon–Sun weekly menu, visit the white-domed Sai Baba Temple east of here, or head north to the Football Ground outside Hanuman Temple.',
  },
];

const npcs = npcDefs.map((def) => {
  const m = createCharacterMesh({
    name: def.name,
    hairStyle: def.hairStyle,
    bodyShape: def.bodyShape,
    shirtColor: def.shirt,
    pantsColor: def.pants,
    skinColor: '#cf9568',
    hasBackpack: false,
  });
  m.root.position.set(def.x, 0, def.z);
  campus.scene.add(m.root);
  campus.interactables.push({
    id: def.id,
    x: def.x,
    z: def.z,
    radius: 3.6,
    label: `Talk to ${def.name}`,
    type: 'npc',
    npcDef: def,
  });
  return { ...def, mesh: m };
});

const wanderers = [
  { name: 'Riya Kapoor', hairStyle: 'long', x: -4, z: 60, minZ: 14, maxZ: 74, dir: -1, speed: 2.3, color: '#eab308', pack: true },
  { name: 'Dev Nair', hairStyle: 'short', x: -2, z: -10, minZ: -64, maxZ: 4, dir: 1, speed: 2.5, color: '#10b981', pack: true },
  { name: 'Aanya Mehta', hairStyle: 'bob', x: 14, z: 12, minX: -2, maxX: 48, dir: 1, speed: 2.2, color: '#3b82f6', pack: false },
  { name: 'Ishaan Rao', hairStyle: 'curly', x: 38, z: -54, minX: 28, maxX: 56, dir: 1, speed: 3.0, color: '#ef4444', pack: false },
  { name: 'Kunal Sharma', hairStyle: 'short', x: -6, z: -78, minZ: -98, maxZ: -60, dir: -1, speed: 2.1, color: '#8b5cf6', pack: true },
].map((w) => {
  const m = createCharacterMesh({
    name: w.name,
    hairStyle: w.hairStyle,
    shirtColor: w.color,
    pantsColor: '#334155',
    hasBackpack: w.pack,
  });
  m.root.position.set(w.x, 0, w.z);
  campus.scene.add(m.root);
  campus.interactables.push({
    id: `wanderer_${w.name.toLowerCase().replaceAll(' ', '_')}`,
    x: w.x,
    z: w.z,
    radius: 2.8,
    label: `Talk to ${w.name}`,
    type: 'dialogue',
    speaker: w.name,
    text: `Hi, I'm ${w.name}. Enjoy exploring the IILM campus!`,
    followCharacter: m,
  });
  return { ...w, mesh: m };
});

// ===== CHESS CONTROLLER (full-fledged vs AI) =====
const chessUI = createChessController({
  onMoveCallback: () => {
    if (campus.animated.chessPiece) {
      campus.animated.chessPiece.position.z =
        campus.animated.chessPiece.position.z > 38.2 ? 37.8 : 39.0;
    }
  },
  onCloseCallback: () => {},
});

// ===== FREE EXPLORE HEADER =====
questTitleEl.textContent = 'Free Explore Mode';
questDescEl.textContent =
  'Enter any building & visit every floor, play full Chess vs AI, kick football, ring temple bells, or fast travel via Map [M].';

// ===== TOAST & DIALOGUE =====
let toastTimer = null;
function showToast(msg, ms = 3200) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
}

let dialogueOpen = false;
function openDialogue(speaker, text) {
  dialogueSpeaker.textContent = speaker;
  dialogueText.textContent = text;
  dialogueBox.classList.remove('hidden');
  dialogueOpen = true;
}

function closeDialogue() {
  dialogueBox.classList.add('hidden');
  dialogueOpen = false;
}

function exitMotorbike() {
  if (!drivingMotorbike || !campus.animated.motorbike) return;
  drivingMotorbike = false;
  bikeSpeed = 0;
  playerMesh.root.visible = true;
  playerMesh.setMotorbikePose(false);
  player.x = campus.animated.motorbike.position.x - 2;
  player.z = campus.animated.motorbike.position.z;
  player.y = 0;
  showToast('Parked Motorbike');
}

dialogueCloseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  closeDialogue();
});

// Close map & chess modals when tapping the dark backdrop
mapModal.addEventListener('click', (e) => {
  if (e.target === mapModal) toggleMap(false);
});
document.getElementById('chess-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'chess-modal') chessUI.close();
});

// ===== FLOOR SWITCHER UI =====
function updateFloorSwitcher() {
  if (!activeBuilding || activeBuilding.floors <= 1) {
    floorSwitcher.classList.add('hidden');
    floorSwitcher.innerHTML = '';
    return;
  }
  floorSwitcher.innerHTML = '';
  for (let i = 0; i < activeBuilding.floors; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `floor-btn ${i === activeFloorIdx ? 'active' : ''}`;
    btn.textContent = i === 0 ? 'G' : `${i + 1}F`;
    btn.title = activeBuilding.floorLabels[i] || `Floor ${i + 1}`;
    btn.addEventListener('click', () => {
      btn.blur();
      switchFloor(i);
    });
    floorSwitcher.appendChild(btn);
  }
  floorSwitcher.classList.remove('hidden');
}

// ===== SCENE & FLOOR SWITCHING =====
let switching = false;

function enterBuilding(buildingId, floorIdx = 0) {
  const b = BUILDINGS.find((x) => x.id === buildingId);
  if (!b || switching) return;
  switching = true;
  sound.playDoor();
  fadeOverlay.classList.add('active');
  setTimeout(() => {
    activeWorld.scene.remove(playerMesh.root);
    activeBuilding = b;
    activeFloorIdx = floorIdx;
    activeWorld = getOrBuildInterior(b, floorIdx);
    currentSceneKey = b.id;
    activeWorld.scene.add(playerMesh.root);

    player.x = 0;
    player.z = activeWorld.bounds.maxZ - 2.6;
    player.y = 0;
    player.vy = 0;
    player.facing = Math.PI;
    yaw = 0;

    zoneSubHint.textContent = `${b.name} — ${b.floorLabels[floorIdx]}`;
    locationPill.textContent = `${b.name} • ${b.floorLabels[floorIdx]}`;
    updateFloorSwitcher();
    closeDialogue();
    setTimeout(() => {
      fadeOverlay.classList.remove('active');
      switching = false;
    }, 160);
  }, 260);
}

function switchFloor(floorIdx) {
  if (!activeBuilding || floorIdx === activeFloorIdx || switching) return;
  if (floorIdx < 0 || floorIdx >= activeBuilding.floors) return;
  switching = true;
  sound.playChime();
  fadeOverlay.classList.add('active');
  setTimeout(() => {
    activeWorld.scene.remove(playerMesh.root);
    activeFloorIdx = floorIdx;
    activeWorld = getOrBuildInterior(activeBuilding, floorIdx);
    activeWorld.scene.add(playerMesh.root);

    zoneSubHint.textContent = `${activeBuilding.name} — ${activeBuilding.floorLabels[floorIdx]}`;
    locationPill.textContent = `${activeBuilding.name} • ${activeBuilding.floorLabels[floorIdx]}`;
    updateFloorSwitcher();
    showToast(`${activeBuilding.name}: ${activeBuilding.floorLabels[floorIdx]}`);
    setTimeout(() => {
      fadeOverlay.classList.remove('active');
      switching = false;
    }, 140);
  }, 220);
}

function exitToCampus(spawnPos) {
  if (switching) return;
  switching = true;
  sound.playDoor();
  fadeOverlay.classList.add('active');
  setTimeout(() => {
    activeWorld.scene.remove(playerMesh.root);
    activeWorld = campus;
    activeBuilding = null;
    activeFloorIdx = 0;
    currentSceneKey = 'campus';
    campus.scene.add(playerMesh.root);

    player.x = spawnPos.x;
    player.z = spawnPos.z;
    player.y = 0;
    player.vy = 0;
    player.facing = 0;
    yaw = Math.PI;

    zoneSubHint.textContent = 'Campus Outdoors';
    updateFloorSwitcher();
    closeDialogue();
    setTimeout(() => {
      fadeOverlay.classList.remove('active');
      switching = false;
    }, 160);
  }, 260);
}

// ===== MOUSE LOCK TOGGLE (Backspace ONLY!) =====
function toggleMouseLock() {
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  } else {
    canvas.requestPointerLock?.();
  }
}

// ===== INPUT & CAMERA =====
const keys = {};
let yaw = 0;
let pitch = 0.28;
let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let camMode = 0;
const camPresets = [
  { label: 'Camera: Std', dist: 8.6, height: 3.6 },
  { label: 'Camera: Close', dist: 5.4, height: 2.6 },
  { label: 'Camera: High', dist: 14.5, height: 7.4 },
];

window.addEventListener('keydown', (e) => {
  if (!started) return;
  const code = e.code;

  // Backspace strictly toggles Mouse Lock / Unlock
  if (code === 'Backspace') {
    e.preventDefault();
    toggleMouseLock();
    return;
  }

  // Always prevent Space from scrolling or activating focused buttons!
  if (code === 'Space') {
    e.preventDefault();
  }

  keys[code] = true;

  if (code === 'KeyM' && !chessUI.isOpen()) {
    toggleMap();
    return;
  }
  if (code === 'Escape') {
    if (chessUI.isOpen()) chessUI.close();
    else if (!mapModal.classList.contains('hidden')) toggleMap(false);
    else if (dialogueOpen) closeDialogue();
    return;
  }

  // Number keys 1-4 switch floors when inside a multi-floor building!
  if (activeBuilding && !chessUI.isOpen() && !dialogueOpen && mapModal.classList.contains('hidden')) {
    if (code === 'Digit1') { switchFloor(0); return; }
    if (code === 'Digit2') { switchFloor(1); return; }
    if (code === 'Digit3') { switchFloor(2); return; }
    if (code === 'Digit4') { switchFloor(3); return; }
  }

  if (
    code === 'Space' &&
    player.grounded &&
    !dialogueOpen &&
    !chessUI.isOpen() &&
    mapModal.classList.contains('hidden')
  ) {
    player.vy = 7.4;
    player.grounded = false;
    sound.playJump();
  }
  if (code === 'KeyE') {
    if (drivingThar) {
      drivingThar = false;
      tharSpeed = 0;
      playerMesh.root.visible = true;
      player.x = campus.animated.thar.position.x - 3;
      player.z = campus.animated.thar.position.z;
      showToast('Exited THAR');
      return;
    }
    if (drivingMotorbike) {
      exitMotorbike();
      return;
    }
    if (chessUI.isOpen()) return;
    if (dialogueOpen) closeDialogue();
    else if (mapModal.classList.contains('hidden')) tryInteract();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (!started) return;
  dragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => {
  dragging = false;
});
window.addEventListener('mousemove', (e) => {
  if (!started || chessUI.isOpen()) return;
  if (document.pointerLockElement === canvas) {
    yaw -= e.movementX * 0.0032;
    pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.0024, 0.08, 0.85);
  } else if (dragging) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    yaw -= dx * 0.0055;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.004, 0.08, 0.85);
  }
});

canvas.addEventListener('wheel', (e) => {
  if (!started || chessUI.isOpen()) return;
  const p = camPresets[camMode];
  p.dist = THREE.MathUtils.clamp(p.dist + e.deltaY * 0.006, 4.0, 18.0);
});

// ===== INTERACTION =====
let activeInteract = null;

function findNearestInteractable() {
  const list = activeWorld.interactables;
  let best = null;
  let bestDist = Infinity;
  for (const it of list) {
    const position = it.followCharacter?.root.position;
    const ix = position ? position.x : it.followBall ? campus.animated.ball.position.x : it.x;
    const iz = position ? position.z : it.followBall ? campus.animated.ball.position.z : it.z;
    const d = Math.hypot(player.x - ix, player.z - iz);
    if (d <= it.radius && d < bestDist) {
      bestDist = d;
      best = it;
    }
  }
  return best;
}

function tryInteract() {
  const it = activeInteract;
  if (!it) return;

  if (it.type === 'npc') {
    openDialogue(it.npcDef.name, it.npcDef.lines);
  } else if (it.type === 'dialogue') {
    openDialogue(it.speaker, it.text);
  } else if (it.type === 'enter') {
    enterBuilding(it.targetScene, 0);
  } else if (it.type === 'floor') {
    switchFloor(it.targetFloor);
  } else if (it.type === 'exit') {
    exitToCampus(it.spawn);
  } else if (it.type === 'chess') {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    chessUI.open();
  } else if (it.type === 'temple') {
    sound.playBell();
    showToast(`🔔 You rang the bell at ${it.templeName}.`);
  } else if (it.type === 'ball') {
    const b = campus.animated.ball;
    const dirX = b.position.x - player.x;
    const dirZ = b.position.z - player.z;
    const len = Math.hypot(dirX, dirZ) || 1;
    campus.animated.ballVel.set((dirX / len) * 14, 0, (dirZ / len) * 14);
    sound.playKick();
    showToast('Nice kick!');
  } else if (it.type === 'thar') {
    if (currentSceneKey !== 'campus' || !campus.animated.thar) return;
    drivingThar = true;
    tharSpeed = 0;
    playerMesh.root.visible = false;
    player.x = campus.animated.thar.position.x;
    player.z = campus.animated.thar.position.z;
    player.facing = campus.animated.thar.rotation.y;
    showToast('THAR controls: W/S, A/D • Press E to exit');
  } else if (it.type === 'motorbike') {
    if (currentSceneKey !== 'campus' || !campus.animated.motorbike) return;
    drivingMotorbike = true;
    bikeSpeed = 0;
    playerMesh.root.visible = true;
    player.x = campus.animated.motorbike.position.x;
    player.z = campus.animated.motorbike.position.z;
    player.y = 0;
    player.facing = campus.animated.motorbike.rotation.y;
    playerMesh.setMotorbikePose(true);
    showToast('Bullet 650 controls: W/S, A/D • Press E to park');
  }
}

// ===== COLLISION =====
function resolveCollisions(nx, nz) {
  const bounds = currentSceneKey === 'campus' ? CAMPUS_BOUNDS : activeWorld.bounds;
  let x = THREE.MathUtils.clamp(nx, bounds.minX + 1, bounds.maxX - 1);
  let z = THREE.MathUtils.clamp(nz, bounds.minZ + 1, bounds.maxZ - 1);

  for (const c of activeWorld.colliders) {
    const exMinX = c.minX - player.radius;
    const exMaxX = c.maxX + player.radius;
    const exMinZ = c.minZ - player.radius;
    const exMaxZ = c.maxZ + player.radius;
    if (x > exMinX && x < exMaxX && z > exMinZ && z < exMaxZ) {
      const dxL = x - exMinX;
      const dxR = exMaxX - x;
      const dzT = z - exMinZ;
      const dzB = exMaxZ - z;
      const min = Math.min(dxL, dxR, dzT, dzB);
      if (min === dxL) x = exMinX;
      else if (min === dxR) x = exMaxX;
      else if (min === dzT) z = exMinZ;
      else z = exMaxZ;
    }
  }
  return { x, z };
}

// ===== FULL MAP & BUTTONS =====
let mapHitTargets = [];
function toggleMap(force) {
  const open = force !== undefined ? force : mapModal.classList.contains('hidden');
  mapModal.classList.toggle('hidden', !open);
  if (open) {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    mapHitTargets = drawFullMap(fullmapCanvas, player, null);
  }
}

fullmapCanvas.addEventListener('click', (e) => {
  const rect = fullmapCanvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * fullmapCanvas.width;
  const sy = ((e.clientY - rect.top) / rect.height) * fullmapCanvas.height;
  for (const t of mapHitTargets) {
    if (Math.hypot(sx - t.mx, sy - t.my) <= t.r) {
      toggleMap(false);
      if (currentSceneKey !== 'campus') {
        exitToCampus({ x: t.x, z: t.z });
      } else {
        player.x = t.x;
        player.z = t.z;
        player.y = 0;
        player.vy = 0;
        showToast(`Fast traveled to ${t.name}`);
      }
      return;
    }
  }
});

startBtn.addEventListener('click', () => {
  if (!applySelectedAvatar()) return;
  started = true;
  startScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  touchControls.classList.toggle('hidden', !isMobileMode);
  sound.ensure();
  showToast(
    isMobileMode
      ? 'Use left joystick to move & swipe right side to look!'
      : 'Welcome to IILM University! Press [Backspace] to toggle Mouse Lock.',
    4200
  );
});

btnDevice.addEventListener('click', () => {
  applyDeviceMode(!isMobileMode);
  showToast(isMobileMode ? 'Mobile / Tablet touch controls enabled' : 'Desktop keyboard & mouse mode');
});

// ===== TOUCH JOYSTICK, LOOK SWIPE & ACTION BUTTONS =====
const touchMove = { x: 0, y: 0 };
let joyId = null;
let joyOrigin = { x: 0, y: 0 };
let touchRunHeld = false;

joystickZone.addEventListener(
  'touchstart',
  (e) => {
    if (joyId !== null) return;
    const t = e.changedTouches[0];
    joyId = t.identifier;
    const rect = joystickZone.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(t.clientX, t.clientY);
    e.preventDefault();
  },
  { passive: false }
);

function updateJoystick(cx, cy) {
  const maxR = 46;
  let dx = cx - joyOrigin.x;
  let dy = cy - joyOrigin.y;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove.x = dx / maxR;
  touchMove.y = -dy / maxR; // up is positive forward
}

joystickZone.addEventListener(
  'touchmove',
  (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        updateJoystick(t.clientX, t.clientY);
        e.preventDefault();
        break;
      }
    }
  },
  { passive: false }
);

function resetJoystick(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joyId) {
      joyId = null;
      touchMove.x = 0;
      touchMove.y = 0;
      joystickKnob.style.transform = 'translate(0, 0)';
      break;
    }
  }
}
joystickZone.addEventListener('touchend', resetJoystick);
joystickZone.addEventListener('touchcancel', resetJoystick);

// Swipe on canvas to look around (multi-touch safe alongside joystick!)
let lookId = null;
let lastTouchLook = { x: 0, y: 0 };

canvas.addEventListener(
  'touchstart',
  (e) => {
    if (!started || chessUI.isOpen()) return;
    if (lookId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      lookId = t.identifier;
      lastTouchLook = { x: t.clientX, y: t.clientY };
    }
  },
  { passive: true }
);

canvas.addEventListener(
  'touchmove',
  (e) => {
    if (!started || chessUI.isOpen()) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookId) {
        const dx = t.clientX - lastTouchLook.x;
        const dy = t.clientY - lastTouchLook.y;
        lastTouchLook = { x: t.clientX, y: t.clientY };
        yaw -= dx * 0.007;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.005, 0.08, 0.85);
        e.preventDefault();
        break;
      }
    }
  },
  { passive: false }
);

function endLook(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === lookId) {
      lookId = null;
      break;
    }
  }
}
canvas.addEventListener('touchend', endLook);
canvas.addEventListener('touchcancel', endLook);

// Touch action buttons
touchJump.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    if (player.grounded && !dialogueOpen && !chessUI.isOpen() && mapModal.classList.contains('hidden')) {
      player.vy = 7.4;
      player.grounded = false;
      sound.playJump();
    }
  },
  { passive: false }
);

touchRun.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    touchRunHeld = !touchRunHeld;
    touchRun.classList.toggle('active', touchRunHeld);
  },
  { passive: false }
);

touchInteract.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    if (drivingMotorbike) exitMotorbike();
    else if (dialogueOpen) closeDialogue();
    else tryInteract();
  },
  { passive: false }
);

btnMap.addEventListener('click', () => toggleMap());
closeMapBtn.addEventListener('click', () => toggleMap(false));
btnMute.addEventListener('click', () => {
  const m = sound.toggleMute();
  muteLabel.textContent = m ? 'Audio Off' : 'Audio On';
});
btnLock.addEventListener('click', toggleMouseLock);
document.addEventListener('pointerlockchange', () => {
  lockLabel.textContent =
    document.pointerLockElement === canvas ? 'Unlock [⌫]' : 'Mouse Lock [⌫]';
});
btnCam.addEventListener('click', () => {
  camMode = (camMode + 1) % camPresets.length;
  camLabel.textContent = camPresets[camMode].label;
});
btnFull.addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== MAIN LOOP =====
const clock = new THREE.Clock();
let stepAccum = 0;
let lastZone = '';

function updateLocationLabel() {
  if (currentSceneKey !== 'campus' && activeBuilding) {
    locationPill.textContent = `${activeBuilding.name} • ${activeBuilding.floorLabels[activeFloorIdx]}`;
    return;
  }
  let best = 'IILM Campus Grounds';
  let bestD = Infinity;
  for (const z of ZONES) {
    const d = Math.hypot(player.x - z.x, player.z - z.z);
    if (d < z.r && d < bestD) {
      bestD = d;
      best = z.name;
    }
  }
  if (best !== lastZone) {
    lastZone = best;
    locationPill.textContent = best;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  let speedRatio = 0;
  if (
    started &&
    !switching &&
    !dialogueOpen &&
    !chessUI.isOpen() &&
    mapModal.classList.contains('hidden')
  ) {
    let moveF = touchMove.y;
    let moveR = touchMove.x;
    if (keys['KeyW'] || keys['ArrowUp']) moveF += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveF -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveR += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveR -= 1;

    if (drivingMotorbike && campus.animated.motorbike) {
      const throttle = moveF;
      if (Math.abs(throttle) > 0.08) {
        bikeSpeed += throttle * 13 * dt;
      } else {
        bikeSpeed *= Math.pow(0.04, dt);
      }
      bikeSpeed = THREE.MathUtils.clamp(bikeSpeed, -8, 24);
      player.facing -= moveR * 1.55 * dt * (bikeSpeed >= 0 ? 1 : -1);
      const vx = Math.sin(player.facing) * bikeSpeed;
      const vz = Math.cos(player.facing) * bikeSpeed;
      const res = resolveCollisions(player.x + vx * dt, player.z + vz * dt);
      player.x = res.x;
      player.z = res.z;
      campus.animated.motorbike.position.set(player.x, 0, player.z);
      campus.animated.motorbike.rotation.y = player.facing;
      speedRatio = Math.min(1, Math.abs(bikeSpeed) / 10);
    } else if (drivingThar && campus.animated.thar) {
      const throttle = moveF;
      if (Math.abs(throttle) > 0.08) {
        tharSpeed += throttle * 10 * dt;
      } else {
        tharSpeed *= Math.pow(0.05, dt);
      }
      tharSpeed = THREE.MathUtils.clamp(tharSpeed, -7.5, 20.25);
      player.facing -= moveR * 1.25 * dt * (tharSpeed >= 0 ? 1 : -1);
      const vx = Math.sin(player.facing) * tharSpeed;
      const vz = Math.cos(player.facing) * tharSpeed;
      const res = resolveCollisions(player.x + vx * dt, player.z + vz * dt);
      player.x = res.x;
      player.z = res.z;
      campus.animated.thar.position.set(player.x, 0, player.z);
      campus.animated.thar.rotation.y = player.facing;
      speedRatio = Math.min(1, Math.abs(tharSpeed) / 8);
    } else {
      const len = Math.hypot(moveF, moveR);
      if (len > 0.08) {
      const mag = Math.min(1, len);
      moveF /= len;
      moveR /= len;
      const running = !!(keys['ShiftLeft'] || keys['ShiftRight'] || touchRunHeld || (isMobileMode && mag > 0.85));
      const speed = (running ? 13.5 : 7.8) * mag;
      speedRatio = (running ? 1.5 : 0.9) * mag;

      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const vx = (-sinY * moveF + cosY * moveR) * speed;
      const vz = (-cosY * moveF - sinY * moveR) * speed;

      const res = resolveCollisions(player.x + vx * dt, player.z + vz * dt);
      player.x = res.x;
      player.z = res.z;

      const targetFacing = Math.atan2(vx, vz);
      let diff = targetFacing - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * Math.min(1, dt * 12);

      if (player.grounded) {
        stepAccum += dt * (running ? 1.55 : 1.0);
        if (stepAccum > 0.36) {
          stepAccum = 0;
          sound.playStep(running);
        }
      }
      }
    }
  }

  player.vy -= 21 * dt;
  player.y += player.vy * dt;
  if (player.y <= 0) {
    player.y = 0;
    player.vy = 0;
    player.grounded = true;
  }

  if (drivingMotorbike) {
    playerMesh.root.position.set(
      player.x - Math.sin(player.facing) * 0.2,
      0.32,
      player.z - Math.cos(player.facing) * 0.2
    );
    playerMesh.root.rotation.y = player.facing;
  } else {
    playerMesh.root.position.set(player.x, player.y, player.z);
    playerMesh.root.rotation.y = player.facing;
  }
  playerMesh.animate(speedRatio, t);

  if (currentSceneKey === 'campus') {
    npcs.forEach((n) => n.mesh.animate(0, t));
    wanderers.forEach((w) => {
      if (w.minZ !== undefined) {
        w.z += w.dir * w.speed * dt;
        if (w.z > w.maxZ) w.dir = -1;
        if (w.z < w.minZ) w.dir = 1;
        w.mesh.root.rotation.y = w.dir > 0 ? 0 : Math.PI;
      } else {
        w.x += w.dir * w.speed * dt;
        if (w.x > w.maxX) w.dir = -1;
        if (w.x < w.minX) w.dir = 1;
        w.mesh.root.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      w.mesh.root.position.set(w.x, 0, w.z);
      w.mesh.animate(0.75, t);
    });

    const ball = campus.animated.ball;
    const bv = campus.animated.ballVel;
    if (bv.lengthSq() > 0.01) {
      ball.position.x = THREE.MathUtils.clamp(ball.position.x + bv.x * dt, 24, 64);
      ball.position.z = THREE.MathUtils.clamp(ball.position.z + bv.z * dt, -65, -43);
      bv.multiplyScalar(Math.pow(0.28, dt));
      ball.rotation.x += bv.z * dt * 1.4;
      ball.rotation.z -= bv.x * dt * 1.4;
    }
  } else {
    activeWorld.fans.forEach((f) => {
      f.rotation.y += dt * 4.5;
    });
  }

  // Smooth third-person spring-arm camera that NEVER clips behind walls or ceilings!
  const preset = camPresets[camMode];
  const camDist = currentSceneKey === 'campus' ? preset.dist : Math.min(preset.dist, 7.6);
  const pivotX = player.x;
  const pivotY = player.y + 1.65;
  const pivotZ = player.z;

  let desX = pivotX + Math.sin(yaw) * Math.cos(pitch) * camDist;
  let desZ = pivotZ + Math.cos(yaw) * Math.cos(pitch) * camDist;
  let desY = pivotY + (preset.height - 1.65) + Math.sin(pitch) * camDist * 0.45;

  // Clamp ceiling indoors
  if (currentSceneKey !== 'campus' && activeWorld.ceilingY) {
    desY = Math.min(desY, activeWorld.ceilingY - 0.65);
  }

  // Analytical 2D segment-vs-AABB raycast (keeps camera cleanly in front of walls & partitions!)
  const rayDX = desX - pivotX;
  const rayDZ = desZ - pivotZ;
  let hitT = 1.0;

  function testRayAABB(minX, maxX, minZ, maxZ) {
    let tmin = 0;
    let tmax = hitT;
    if (Math.abs(rayDX) < 1e-6) {
      if (pivotX < minX || pivotX > maxX) return;
    } else {
      const inv = 1 / rayDX;
      let t1 = (minX - pivotX) * inv;
      let t2 = (maxX - pivotX) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }
    if (Math.abs(rayDZ) < 1e-6) {
      if (pivotZ < minZ || pivotZ > maxZ) return;
    } else {
      const inv = 1 / rayDZ;
      let t1 = (minZ - pivotZ) * inv;
      let t2 = (maxZ - pivotZ) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }
    if (tmin > 0.02 && tmin < hitT) {
      hitT = tmin;
    }
  }

  // Check wall colliders (all colliders outdoors except tiny low props; tagged isWall partitions indoors)
  const wallPad = 0.45;
  for (const c of activeWorld.colliders) {
    if (currentSceneKey !== 'campus' && !c.isWall) continue;
    testRayAABB(c.minX - wallPad, c.maxX + wallPad, c.minZ - wallPad, c.maxZ + wallPad);
  }

  // Keep camera strictly inside room outer walls when indoors
  if (currentSceneKey !== 'campus' && activeWorld.bounds) {
    const b = activeWorld.bounds;
    const bxMin = b.minX - 0.15;
    const bxMax = b.maxX + 0.15;
    const bzMin = b.minZ - 0.15;
    const bzMax = b.maxZ + 0.15;
    if (rayDX < -1e-6) hitT = Math.min(hitT, Math.max(0.08, (bxMin - pivotX) / rayDX));
    if (rayDX > 1e-6) hitT = Math.min(hitT, Math.max(0.08, (bxMax - pivotX) / rayDX));
    if (rayDZ < -1e-6) hitT = Math.min(hitT, Math.max(0.08, (bzMin - pivotZ) / rayDZ));
    if (rayDZ > 1e-6) hitT = Math.min(hitT, Math.max(0.08, (bzMax - pivotZ) / rayDZ));
  }

  const safeT = Math.max(0.18, hitT - 0.04);
  const safePos = new THREE.Vector3(
    pivotX + rayDX * safeT,
    Math.max(0.85, pivotY + (desY - pivotY) * Math.max(0.35, safeT)),
    pivotZ + rayDZ * safeT
  );
  // Snap quickly inward when blocked so walls never flash across view; ease smoothly outward
  const lerpRate = safeT < 0.92 ? 0.55 : Math.min(1, dt * 10);
  camera.position.lerp(safePos, lerpRate);
  camera.lookAt(pivotX, pivotY, pivotZ);

  if (!started) {
    yaw = Math.sin(t * 0.16) * 0.35;
  }

  if (started && !dialogueOpen && !chessUI.isOpen() && mapModal.classList.contains('hidden')) {
    activeInteract = drivingMotorbike
      ? campus.interactables.find((interactable) => interactable.type === 'motorbike') || null
      : findNearestInteractable();
    if (activeInteract) {
      interactLabel.textContent =
        drivingMotorbike && activeInteract.type === 'motorbike'
          ? 'Park Motorbike'
          : activeInteract.label;
      interactPrompt.classList.remove('hidden');
      touchInteract.textContent = interactLabel.textContent;
      touchInteract.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
      touchInteract.classList.add('hidden');
    }
  } else {
    interactPrompt.classList.add('hidden');
    touchInteract.classList.add('hidden');
  }

  if (started) {
    updateLocationLabel();
    drawMinimap(minimapCanvas, player, yaw, null, currentSceneKey);
  }

  renderer.render(activeWorld.scene, camera);
}

animate();

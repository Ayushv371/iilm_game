import * as THREE from 'three';
import { BUILDINGS, CAMPUS_BOUNDS } from './campusData.js';
import {
  createBrickTexture,
  createPaverTexture,
  createGrassTexture,
  createFootballFieldTexture,
  createChessboardTexture,
  createSignTexture,
  createWindowTexture,
  createBannerTexture,
  createEmblemTexture,
  createUniversityGateTexture,
} from './textures.js';

export function buildCampusScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9ecbe8');
  scene.fog = new THREE.Fog('#c8e1f2', 110, 260);
  const logoTexture = new THREE.TextureLoader().load(
    `${import.meta.env.BASE_URL}iilm-logo.png`
  );
  logoTexture.colorSpace = THREE.SRGBColorSpace;
  logoTexture.repeat.set(224 / 225, 64 / 225);
  logoTexture.offset.set(0, 81 / 225);

  const colliders = []; // { minX, maxX, minZ, maxZ }
  const interactables = []; // { id, x, z, radius, label, type, ... }
  const animated = { chessPiece: null, ball: null, ballVel: new THREE.Vector3(), flag: null, trees: [], thar: null };

  // Lighting
  const hemi = new THREE.HemisphereLight('#e8f4ff', '#6c8c4a', 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff5de', 1.45);
  sun.position.set(65, 95, 55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 280;
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Subtle sun disc in the sky
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(7, 16, 16),
    new THREE.MeshBasicMaterial({ color: '#fff7d6' })
  );
  sunDisc.position.set(140, 160, 110);
  scene.add(sunDisc);

  // Shared materials
  const grassTex = createGrassTexture(24, 24, '#5e9649');
  const paverTex = createPaverTexture(3, 18);
  const plazaTex = createPaverTexture(8, 8);
  const windowTex = createWindowTexture(2, 2);
  const glassTex = createWindowTexture(3, 2, '#d9d4cb');

  const concreteMat = new THREE.MeshStandardMaterial({ color: '#ded8ce', roughness: 0.88 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#5c4b42', roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c8bfb3', roughness: 0.92 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#535860', roughness: 0.94 });
  const roadLineMat = new THREE.MeshStandardMaterial({ color: '#e5e2d8', roughness: 0.9 });
  const windowMat = new THREE.MeshStandardMaterial({ map: windowTex, roughness: 0.28, metalness: 0.25 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.65 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: '#ef7627', roughness: 0.6 });
  const brickWallTex = createBrickTexture('#924030', '#c7bab0', 10, 2);
  const brickWallMat = new THREE.MeshStandardMaterial({ map: brickWallTex, roughness: 0.88 });

  // Ground plane (expanded beyond perimeter)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 380),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Helper to add a flat paved road/walkway
  function addPath(x, z, w, d, mat = null, y = 0.04) {
    const tex = createPaverTexture(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4)));
    const m = mat || new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), m);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  function addCollider(x, z, w, d) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  // ===== ROADS & WALKWAYS (matching hand-drawn layout) =====
  // Main North-South central spine from Gate 3 up to Engineering Block & Gate 1
  addPath(-4, 0, 8, 212);
  // South Gate 3 entrance avenue
  addPath(-16, 98, 12, 22, new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.88 }));
  // East-West avenue from Gate 3 across to Faculty Parking & Gate 2
  addPath(18, 86, 68, 7, asphaltMat, 0.05);
  // Gate 2 vertical connector
  addPath(42, 97, 8, 18, asphaltMat, 0.05);
  // Connector past Admission & Campus Commons to Foundation Greenery
  addPath(-10, 48, 24, 6);
  // Plaza in front of Campus Commons & Admission
  addPath(-20, 56, 22, 10);
  // East-West path past Foundation Block -> PGDM -> Boys Hostel
  addPath(22, 12, 72, 6);
  // Connector up to Boys Hostel courtyard
  addPath(52, 6, 10, 14);
  // Walkway around Cafeterias & Sai Baba Temple
  addPath(4, -24, 34, 6);
  addPath(24, -28, 10, 26);
  // North connector between Law/Admin/SVH and Engineering/Gate 1
  addPath(-4, -84, 30, 6);
  addPath(26, -98, 8, 24, asphaltMat, 0.05);

  // Subtle dashed center lines on faculty asphalt road
  for (let x = -10; x <= 46; x += 6) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.02, 0.25), roadLineMat);
    dash.position.set(x, 0.1, 86);
    scene.add(dash);
  }

  // ===== CAMPUS PERIMETER BRICK WALL =====
  function addWall(x, z, w, d, h = 3.2) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brickWallMat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.25, d + 0.3), concreteMat);
    cap.position.set(x, h + 0.1, z);
    scene.add(cap);
    addCollider(x, z, w, d);
  }

  // West wall
  addWall(CAMPUS_BOUNDS.minX - 2, -2, 1.4, 232);
  // East wall
  addWall(CAMPUS_BOUNDS.maxX + 2, -2, 1.4, 232);
  // South wall (gaps for Gate 3 at x=-16 and Gate 2 at x=42)
  addWall(-45, 112, 46, 1.4);
  addWall(14, 112, 46, 1.4);
  addWall(69, 112, 46, 1.4);
  // North wall (gap for Gate 1 at x=26)
  addWall(-24, -116, 86, 1.4);
  addWall(62, -116, 60, 1.4);

  // ===== RED-BRICK UNIVERSITY BUILDINGS =====
  function createBuilding(b) {
    const floorH = 3.7;
    const h = b.floors * floorH;
    const group = new THREE.Group();
    group.position.set(b.x, 0, b.z);

    // Brick body
    const bTex = createBrickTexture(b.color, '#c8bcb0', Math.max(2, Math.round(b.w / 5)), b.floors);
    const brickMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), brickMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Concrete plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.7, 0.7, b.d + 0.7), concreteMat);
    plinth.position.y = 0.35;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Horizontal concrete belt courses per floor
    for (let f = 1; f <= b.floors; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.45, 0.28, b.d + 0.45), concreteMat);
      band.position.y = f * floorH;
      group.add(band);
    }

    // Parapet roof wall
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 0.9, b.d + 0.6), darkTrimMat);
    parapet.position.y = h + 0.45;
    group.add(parapet);
    const roofInner = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.6, 0.3, b.d - 0.6), roofMat);
    roofInner.position.y = h + 0.78;
    group.add(roofInner);

    // Windows on all four facades
    const winW = 2.0;
    const winH = 1.9;
    const winGeom = new THREE.BoxGeometry(winW, winH, 0.14);
    const matToUse = b.id === 'admin' || b.id === 'engineering'
      ? new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.32 })
      : windowMat;

    for (let f = 0; f < b.floors; f++) {
      const wy = f * floorH + 2.05;
      // Front & Back (Z faces)
      const countZ = Math.max(2, Math.floor((b.w - 3) / 3.8));
      for (let i = 0; i < countZ; i++) {
        const wx = -((countZ - 1) * 3.6) / 2 + i * 3.6;
        const wf = new THREE.Mesh(winGeom, matToUse);
        wf.position.set(wx, wy, b.d / 2 + 0.05);
        group.add(wf);
        const wb = new THREE.Mesh(winGeom, matToUse);
        wb.position.set(wx, wy, -b.d / 2 - 0.05);
        group.add(wb);
      }
      // Left & Right (X faces)
      const countX = Math.max(2, Math.floor((b.d - 3) / 3.8));
      for (let i = 0; i < countX; i++) {
        const wz = -((countX - 1) * 3.6) / 2 + i * 3.6;
        const wl = new THREE.Mesh(winGeom, matToUse);
        wl.rotation.y = Math.PI / 2;
        wl.position.set(-b.w / 2 - 0.05, wy, wz);
        group.add(wl);
        const wr = new THREE.Mesh(winGeom, matToUse);
        wr.rotation.y = Math.PI / 2;
        wr.position.set(b.w / 2 + 0.05, wy, wz);
        group.add(wr);
      }
    }

    // Entrance portico & crisp red signboard
    const signTex = createSignTexture(b.name.toUpperCase(), '#8b1e1b', '#ffffff', b.sub);
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(b.w * 0.72, 11.5), 2.1, 0.28),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
    );

    const doorMat = new THREE.MeshStandardMaterial({
      color: b.enterable ? '#2c3e50' : '#4a3728',
      roughness: 0.5,
      metalness: 0.2,
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 3.0), concreteMat);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.7, 0.2), doorMat);

    if (b.signFace === 'south') {
      signMesh.position.set(0, h + 1.9, b.d / 2 + 0.15);
      canopy.position.set(0, 3.3, b.d / 2 + 1.4);
      door.position.set(0, 1.35, b.d / 2 + 0.12);
      // Canopy pillars
      [-2.3, 2.3].forEach((px) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.2, 8), concreteMat);
        p.position.set(px, 1.6, b.d / 2 + 2.4);
        group.add(p);
      });
    } else {
      signMesh.rotation.y = Math.PI / 2;
      signMesh.position.set(b.w / 2 + 0.15, h + 1.9, 0);
      canopy.rotation.y = Math.PI / 2;
      canopy.position.set(b.w / 2 + 1.4, 3.3, 0);
      door.rotation.y = Math.PI / 2;
      door.position.set(b.w / 2 + 0.12, 1.35, 0);
      [-2.3, 2.3].forEach((pz) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.2, 8), concreteMat);
        p.position.set(b.w / 2 + 2.4, 1.6, pz);
        group.add(p);
      });
    }

    // Sign supports
    group.add(signMesh, canopy, door);

    // Glowing entrance mat if enterable
    if (b.enterable) {
      const matPos = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.08, 2.0),
        new THREE.MeshStandardMaterial({ color: '#f2a900', emissive: '#a06a00', emissiveIntensity: 0.35 })
      );
      if (b.signFace === 'south') {
        matPos.position.set(0, 0.08, b.d / 2 + 1.2);
      } else {
        matPos.rotation.y = Math.PI / 2;
        matPos.position.set(b.w / 2 + 1.2, 0.08, 0);
      }
      group.add(matPos);

      interactables.push({
        id: `enter_${b.id}`,
        x: b.x + b.doorOffset.x,
        z: b.z + b.doorOffset.z,
        radius: 4.2,
        label: `Enter ${b.name} (${b.floors === 1 ? '1 Floor' : `${b.floors} Floors`})`,
        type: 'enter',
        targetScene: b.id,
      });
    }

    scene.add(group);
    addCollider(b.x, b.z, b.w + 0.6, b.d + 0.6);
  }

  BUILDINGS.forEach(createBuilding);

  // ===== GATE 3 + FINGERPRINT TURNSTILES + IILM EMBLEM (matches Photo 4!) =====
  function buildGate(x, z, title, hasTurnstiles = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    // Two brick pillars
    [-5.5, 5.5].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 1.6), brickWallMat);
      pillar.position.set(px, 2.6, 0);
      pillar.castShadow = true;
      g.add(pillar);
    });
    // Overhead beam + sign
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.8, 1.8), darkTrimMat);
    beam.position.set(0, 5.4, 0);
    g.add(beam);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 1.75, 0.28),
      new THREE.MeshStandardMaterial({
        map: createUniversityGateTexture(),
        roughness: 0.4,
      })
    );
    sign.position.set(0, 5.4, 0.95);
    g.add(sign);
    const signBack = sign.clone();
    signBack.position.set(0, 5.4, -0.95);
    signBack.rotation.y = Math.PI;
    g.add(signBack);

    // Official IILM logo plaque on the front and back of every campus gate.
    const gateLogoMat = new THREE.MeshBasicMaterial({
      map: logoTexture,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const gateLogo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.5), gateLogoMat);
    gateLogo.position.set(0, 3.05, 1.05);
    g.add(gateLogo);
    const gateLogoBack = gateLogo.clone();
    gateLogoBack.position.z = -1.05;
    gateLogoBack.rotation.y = Math.PI;
    g.add(gateLogoBack);

    if (hasTurnstiles) {
      // 5 biometric fingerprint entry turnstile lanes (exact detail from sketch!)
      const boothMat = new THREE.MeshStandardMaterial({ color: '#cfd4dc', roughness: 0.4, metalness: 0.5 });
      const scannerMat = new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.6 });
      for (let i = -2; i <= 2; i++) {
        const lane = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 1.8), boothMat);
        lane.position.set(i * 1.9, 0.58, -5);
        g.add(lane);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.35), scannerMat);
        pad.position.set(i * 1.9, 1.2, -4.4);
        g.add(pad);
      }
      // Guard booth beside Gate 3
      const guardBooth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 2.6), whiteMat);
      guardBooth.position.set(-7.6, 1.4, -3.5);
      guardBooth.castShadow = true;
      g.add(guardBooth);
      const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.3, 3.1), darkTrimMat);
      boothRoof.position.set(-7.6, 2.9, -3.5);
      g.add(boothRoof);

      // Curved stone IILM emblem monument on the right (matches Photo 4 & 6!)
      const emblem = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 3.0, 0.7),
        new THREE.MeshStandardMaterial({ map: createEmblemTexture() })
      );
      emblem.position.set(10.5, 1.5, -5.5);
      emblem.rotation.y = -0.35;
      emblem.castShadow = true;
      g.add(emblem);
      const entranceLogo = new THREE.Mesh(
        new THREE.PlaneGeometry(4.0, 1.15),
        new THREE.MeshBasicMaterial({
          map: logoTexture,
          transparent: true,
          side: THREE.DoubleSide,
        })
      );
      entranceLogo.position.set(10.5, 1.55, -5.02);
      entranceLogo.rotation.y = -0.35;
      g.add(entranceLogo);

      // Traffic cones
      const coneMat = new THREE.MeshStandardMaterial({ color: '#e85d04', roughness: 0.5 });
      [[-4.2, -8], [4.2, -8], [-4.2, 2.5], [4.2, 2.5]].forEach(([cx, cz]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 8), coneMat);
        cone.position.set(cx, 0.42, cz);
        g.add(cone);
      });
    }

    scene.add(g);
  }

  buildGate(-16, 111.5, 'GATE 3 • STUDENT ENTRY', true);
  buildGate(42, 111.5, 'GATE 2 • FACULTY ENTRY', false);
  buildGate(26, -115.5, 'GATE 1 • MAIN ENTRY', false);

  // ===== GIANT OUTDOOR CHESS BOARD (matches Photo 3!) =====
  const chessX = 8;
  const chessZ = 36;
  const boardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(10.4, 0.2, 10.4),
    new THREE.MeshStandardMaterial({ map: createChessboardTexture(), roughness: 0.7 })
  );
  boardMesh.position.set(chessX, 0.1, chessZ);
  boardMesh.receiveShadow = true;
  scene.add(boardMesh);

  function addChessPiece(x, z, type, isWhite) {
    const mat = new THREE.MeshStandardMaterial({
      color: isWhite ? '#f6f3ec' : '#262b33',
      roughness: 0.35,
      metalness: 0.12,
    });
    const p = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.28, 12), mat);
    base.position.y = 0.14;
    p.add(base);

    const h = type === 'king' ? 1.55 : type === 'queen' ? 1.4 : type === 'pawn' ? 0.82 : 1.15;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, h, 12), mat);
    stem.position.y = 0.28 + h / 2;
    stem.castShadow = true;
    p.add(stem);

    if (type === 'king' || type === 'queen') {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), mat);
      crown.position.y = 0.28 + h + 0.12;
      p.add(crown);
    } else if (type === 'rook') {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.25, 8), mat);
      top.position.y = 0.28 + h + 0.08;
      p.add(top);
    } else {
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), mat);
      head.position.y = 0.28 + h + 0.08;
      p.add(head);
    }

    p.position.set(x, 0.2, z);
    scene.add(p);
    return p;
  }

  const backRank = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
  for (let i = 0; i < 8; i++) {
    const ox = chessX - 4.2 + i * 1.2;
    addChessPiece(ox, chessZ + 4.2, backRank[i], true);
    const wp = addChessPiece(ox, chessZ + 3.0, 'pawn', true);
    if (i === 4) animated.chessPiece = wp;
    addChessPiece(ox, chessZ - 4.2, backRank[i], false);
    addChessPiece(ox, chessZ - 3.0, 'pawn', false);
  }
  interactables.push({
    id: 'chess_interact',
    x: chessX,
    z: chessZ + 5.8,
    radius: 5.5,
    label: 'Make a Chess Move',
    type: 'chess',
  });

  // ===== SMALL TEMPLE BESIDE CHESS GREENERY =====
  function buildTemple(x, z, title, isSai = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(isSai ? 5.2 : 3.4, isSai ? 5.6 : 3.8, 0.5, 8), whiteMat);
    step1.position.y = 0.25;
    step1.receiveShadow = true;
    g.add(step1);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(isSai ? 4.2 : 2.7, isSai ? 4.5 : 2.9, 0.6, 8), concreteMat);
    plinth.position.y = 0.8;
    g.add(plinth);

    const pillarCount = isSai ? 6 : 4;
    const pr = isSai ? 3.2 : 1.9;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i / pillarCount) * Math.PI * 2;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 10), whiteMat);
      pil.position.set(Math.cos(a) * pr, 2.9, Math.sin(a) * pr);
      pil.castShadow = true;
      g.add(pil);
    }

    // Dome (matches Sai Temple white dome visible in Photo 2!)
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(pr + 0.5, pr + 0.5, 0.6, 12), whiteMat);
    domeBase.position.y = 4.9;
    g.add(domeBase);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(isSai ? 2.8 : 1.85, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      whiteMat
    );
    dome.position.y = 5.2;
    dome.castShadow = true;
    g.add(dome);

    // Finial / Kalash + saffron flag
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 8), saffronMat);
    spire.position.y = isSai ? 8.5 : 7.5;
    g.add(spire);

    // Inner shrine idol pedestal
    const idol = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.1), saffronMat);
    idol.position.y = 1.9;
    g.add(idol);

    // Hanging temple bell
    const bell = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.5, 10),
      new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.75, roughness: 0.25 })
    );
    bell.position.set(0, 4.15, isSai ? 2.0 : 1.2);
    g.add(bell);

    // Small nameplate
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.75, 0.16),
      new THREE.MeshStandardMaterial({ map: createSignTexture(title, '#d97706', '#ffffff') })
    );
    plate.position.set(0, 5.2, isSai ? 3.8 : 2.5);
    g.add(plate);

    scene.add(g);
    addCollider(x, z, isSai ? 6.5 : 4.2, isSai ? 6.5 : 4.2);

    interactables.push({
      id: isSai ? 'sai_temple' : 'hanuman_temple',
      x,
      z: z + (isSai ? 5.6 : 4.0),
      radius: 4.2,
      label: isSai ? 'Ring Bell — Sai Baba Temple' : 'Ring Bell — Hanuman Temple',
      type: 'temple',
      templeName: title,
    });
  }

  buildTemple(24, -28, 'SAI BABA TEMPLE', true);
  buildTemple(10, -56, 'HANUMAN TEMPLE', false);
  buildTemple(8, 22, 'CAMPUS TEMPLE', false);

  // ===== FOOTBALL GROUND (in front of Hanuman Temple!) =====
  const fieldX = 44;
  const fieldZ = -54;
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 26),
    new THREE.MeshStandardMaterial({ map: createFootballFieldTexture(), roughness: 0.96 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(fieldX, 0.06, fieldZ);
  pitch.receiveShadow = true;
  scene.add(pitch);

  // Connecting walkway from Hanuman Temple straight to Football Ground
  addPath(18, -55, 10, 5);

  // Football goals on both ends
  function addGoal(gx, gz, rotY) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4, metalness: 0.5 });
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.0, 8), postMat);
    l.position.set(0, 1.5, -3.2);
    const r = l.clone();
    r.position.set(0, 1.5, 3.2);
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.5, 8), postMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(0, 3.0, 0);
    const net = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.9, 6.3),
      new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, wireframe: true })
    );
    net.position.set(-0.7, 1.45, 0);
    g.add(l, r, cross, net);
    g.position.set(gx, 0, gz);
    g.rotation.y = rotY;
    scene.add(g);
  }
  addGoal(fieldX - 20.5, fieldZ, Math.PI);
  addGoal(fieldX + 20.5, fieldZ, 0);

  // Blue promotional boards along the north sideline
  const bannerLabels = ['INNOVATION', 'EXCELLENCE', 'SPORTS', 'CAMPUS LIFE'];
  bannerLabels.forEach((lbl, i) => {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 3.0, 0.35),
      new THREE.MeshStandardMaterial({ map: createBannerTexture(lbl, i % 2 === 0 ? '#1d4ed8' : '#0f3f72') })
    );
    board.position.set(fieldX - 9 + i * 5.6, 1.5, fieldZ - 14.2);
    board.castShadow = true;
    scene.add(board);
  });

  // Kickable Football!
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 16),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 })
  );
  ball.position.set(fieldX, 0.45, fieldZ);
  ball.castShadow = true;
  scene.add(ball);
  animated.ball = ball;
  interactables.push({
    id: 'kick_ball',
    x: fieldX,
    z: fieldZ,
    radius: 3.0,
    label: 'Kick Football',
    type: 'ball',
    followBall: true,
  });

  // ===== CAFETERIA OUTDOOR SEATING & CHAI STALL =====
  const cafeColors = ['#d9483b', '#f2a900', '#1d6f8a', '#2d8a5b'];
  for (let i = 0; i < 6; i++) {
    const tx = -5 + (i % 3) * 4.8;
    const tz = -17 - Math.floor(i / 3) * 5.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6), darkTrimMat);
    pole.position.set(tx, 1.35, tz);
    scene.add(pole);
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 0.75, 8),
      new THREE.MeshStandardMaterial({ color: cafeColors[i % cafeColors.length], roughness: 0.7 })
    );
    umb.position.set(tx, 2.85, tz);
    umb.castShadow = true;
    scene.add(umb);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.14, 12), concreteMat);
    table.position.set(tx, 0.85, tz);
    scene.add(table);
  }

  // ===== FACULTY PARKING LOT (white SUVs under trees — matches Photo 6!) =====
  addPath(42, 70, 32, 22, asphaltMat, 0.05);
  function addCar(x, z, colorHex = '#f1f5f9', rotY = 0) {
    const car = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.35 });
    const glass = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 4.4), paint);
    chassis.position.y = 0.75;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 2.4), paint);
    cabin.position.set(0, 1.42, -0.25);
    cabin.castShadow = true;
    car.add(cabin);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.52, 2.15), glass);
    wind.position.set(0, 1.4, -0.25);
    car.add(wind);

    [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      car.add(w);
    });

    car.position.set(x, 0, z);
    car.rotation.y = rotY;
    scene.add(car);
    addCollider(x, z, 2.4, 4.5);
    return car;
  }

  function addThar(x, z) {
    const thar = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: '#b8c1b8', roughness: 0.42, metalness: 0.18 });
    const dark = new THREE.MeshStandardMaterial({ color: '#202428', roughness: 0.32, metalness: 0.35 });
    const glass = new THREE.MeshStandardMaterial({ color: '#172a35', roughness: 0.12, metalness: 0.55 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.95 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 4.55), paint);
    chassis.position.y = 0.82;
    chassis.castShadow = true;
    thar.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.08, 2.82), paint);
    cabin.position.set(0, 1.72, -0.15);
    cabin.castShadow = true;
    thar.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 2.95), dark);
    roof.position.set(0, 2.34, -0.15);
    roof.castShadow = true;
    thar.add(roof);

    [-0.82, 0.82].forEach((side) => {
      const windowSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 1.5), glass);
      windowSide.position.set(side, 1.78, -0.16);
      thar.add(windowSide);
    });
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.58, 0.08), glass);
    windshield.position.set(0, 1.78, 1.28);
    thar.add(windshield);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 0.08), dark);
    grille.position.set(0, 1.15, 2.31);
    thar.add(grille);

    const headLightMat = new THREE.MeshStandardMaterial({ color: '#fff1b8', emissive: '#ffe59a', emissiveIntensity: 0.8 });
    [-0.78, 0.78].forEach((side) => {
      const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), headLightMat);
      headlight.rotation.x = Math.PI / 2;
      headlight.position.set(side, 1.16, 2.34);
      thar.add(headlight);
    });

    [[-1.05, 1.48], [1.05, 1.48], [-1.05, -1.48], [1.05, -1.48]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.28, 16), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.48, wz);
      wheel.castShadow = true;
      thar.add(wheel);
    });

    thar.position.set(x, 0, z);
    thar.rotation.y = 0;
    scene.add(thar);
    animated.thar = thar;
    interactables.push({
      id: 'drive_thar',
      x,
      z,
      radius: 5,
      label: 'Drive THAR',
      type: 'thar',
    });
  }

  ['#f8fafc', '#e2e8f0', '#ffffff', '#cbd5e1', '#f8fafc', '#94a3b8'].forEach((c, i) => {
    if (i === 1) addThar(35.4, 65);
    else addCar(31 + i * 4.4, 65, c, 0);
  });
  // North Parking near Gate 1
  addPath(44, -104, 24, 14, asphaltMat, 0.05);
  ['#f8fafc', '#e2e8f0', '#ffffff'].forEach((c, i) => {
    addCar(38 + i * 5.2, -104, c, 0);
  });

  // Scooters parked beside Admission Block (shifted west to keep entrance & NPC clear!)
  for (let i = 0; i < 6; i++) {
    const sx = -35 + i * 1.75;
    const sz = 80.5;
    const sc = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.75, 1.6),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#1f2937' : '#b91c1c', roughness: 0.4 })
    );
    body.position.y = 0.65;
    sc.add(body);
    sc.position.set(sx, 0, sz);
    scene.add(sc);
  }

  // ===== TREES, SHRUBS, BENCHES & LAMPPOSTS =====
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.92 });
  const leafPalette = ['#3f7a38', '#4d8b3f', '#5ca049', '#386e34'];

  function addTree(x, z, scale = 1.0) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.8 * scale, 7), trunkMat);
    trunk.position.y = 1.4 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const mat = new THREE.MeshStandardMaterial({
      color: leafPalette[Math.floor(Math.random() * leafPalette.length)],
      roughness: 0.85,
    });
    const puffs = [
      [0, 3.6, 0, 1.9],
      [-1.0, 3.1, 0.6, 1.3],
      [1.0, 3.2, -0.5, 1.35],
      [0.3, 4.5, 0.2, 1.25],
    ];
    puffs.forEach(([px, py, pz, pr]) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(pr * scale, 0), mat);
      m.position.set(px * scale, py * scale, pz * scale);
      m.castShadow = true;
      g.add(m);
    });
    g.position.set(x, 0, z);
    scene.add(g);
    animated.trees.push(g);
  }

  const treeCoords = [
    // Gate 3 avenue
    [-25, 96], [-6, 96], [-25, 86], [2, 82], [-8, 62], [4, 62],
    // Admission / Faculty parking shade trees (matches Photo 6!)
    [28, 76], [38, 78], [50, 76], [58, 64], [58, 76],
    // Foundation greenery (matches Photo 5!)
    [-4, 34], [-1, 24], [18, 30], [18, 42], [10, 48], [2, 46], [20, 22],
    // Around Football ground
    [26, 40], [38, 42], [52, 42], [68, 42], [74, 24], [74, 14],
    // East greenery around Sai Baba Temple
    [36, -24], [38, -36], [16, -38], [14, -18], [32, -16],
    // Hanuman Temple park
    [2, -62], [18, -62], [2, -50], [20, -50], [8, -44],
    // Along West side behind buildings
    [-46, 70], [-46, 40], [-46, 10], [-46, -22], [-46, -54], [-46, -86],
    // Around Boys Hostel & North Gate (kept clear of Football Ground at x:22..66, z:-67..-41!)
    [82, -10], [82, 10], [56, -22], [74, -44], [74, -64], [54, -76], [42, -88], [10, -104],
  ];
  treeCoords.forEach(([x, z], i) => addTree(x, z, 0.9 + (i % 3) * 0.2));

  // Decorative benches along walkways
  function addBench(x, z, rotY = 0) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#7c4d2e', roughness: 0.85 });
    const iron = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.5, metalness: 0.6 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.65), wood);
    seat.position.y = 0.5;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.1), wood);
    back.position.set(0, 0.82, -0.28);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.6), iron);
    legL.position.set(-0.9, 0.25, 0);
    const legR = legL.clone();
    legR.position.x = 0.9;
    g.add(seat, back, legL, legR);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }
  addBench(-8.5, 30, Math.PI / 2);
  addBench(-8.5, 16, Math.PI / 2);
  addBench(0.5, 42, 0);
  addBench(14, -22, 0);
  addBench(-8.5, -38, Math.PI / 2);
  addBench(-8.5, -62, Math.PI / 2);

  // Lampposts along the main spine
  function addLamp(x, z) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 5.0, 8),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 })
    );
    pole.position.set(x, 2.5, z);
    scene.add(pole);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.4 })
    );
    bulb.position.set(x, 5.1, z);
    scene.add(bulb);
  }
  for (let z = -80; z <= 80; z += 26) {
    addLamp(-8.2, z);
  }

  return { scene, colliders, interactables, animated };
}

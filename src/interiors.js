import * as THREE from 'three';
import { createInteriorTileTexture, createSignTexture, createMessMenuTexture } from './textures.js';
import { createCharacterMesh } from './characters.js';

const STUDENT_SHIRTS = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#be185d', '#334155'];

function addCharacterInteraction(interactables, character, x, z, text) {
  interactables.push({
    id: `talk_to_character_${interactables.length}`,
    x,
    z,
    radius: 2.8,
    label: `Talk to ${character.name}`,
    type: 'dialogue',
    speaker: character.name,
    text: text || `Hi, I'm ${character.name}. Welcome to IILM!`,
    followCharacter: character,
  });
}

function buildRoomShell(scene, w, d, h, floorMat, wallColor = '#f4f1ea', ceilingColor = '#ebe7df') {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: ceilingColor, roughness: 0.9 })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = h;
  scene.add(ceil);

  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 });
  [
    [0, h / 2, -d / 2, w, h, 0.4],
    [0, h / 2, d / 2, w, h, 0.4],
    [-w / 2, h / 2, 0, 0.4, h, d],
    [w / 2, h / 2, 0, 0.4, h, d],
  ].forEach(([x, y, z, sx, sy, sz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  });

  scene.add(new THREE.HemisphereLight('#fffdf6', '#d9d3c8', 1.18));
  const key = new THREE.DirectionalLight('#ffffff', 0.85);
  key.position.set(10, 14, 8);
  scene.add(key);
}

function addCeilingFan(scene, x, y, z) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.6 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), metal);
  rod.position.y = 0.45;
  g.add(rod);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), metal);
  g.add(hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.22), metal);
    const a = (i / 3) * Math.PI * 2;
    blade.rotation.y = a;
    blade.position.set(Math.cos(a) * 0.85, 0, -Math.sin(a) * 0.85);
    g.add(blade);
  }
  g.position.set(x, y, z);
  scene.add(g);
  return g;
}

function addExitDoor(scene, zPos, spawn, label, interactables) {
  const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 3.0, 0.25),
    new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.55 })
  );
  exitDoor.position.set(0, 1.5, zPos + 0.25);
  scene.add(exitDoor);
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.62, 0.15),
    new THREE.MeshStandardMaterial({ map: createSignTexture('EXIT TO CAMPUS', '#15803d', '#fff') })
  );
  exitSign.position.set(0, 3.45, zPos + 0.2);
  scene.add(exitSign);

  interactables.push({
    id: 'exit_building',
    x: 0,
    z: zPos - 1.2,
    radius: 3.4,
    label: `Exit to ${label}`,
    type: 'exit',
    spawn,
  });
}

function addElevatorKiosk(scene, x, z, building, floorIdx, interactables, colliders) {
  if (building.floors <= 1) return;
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.55 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.25, metalness: 0.7 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.2, 0.8), metal);
  box.position.y = 1.6;
  g.add(box);
  const doors = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.84), doorMat);
  doors.position.y = 1.25;
  g.add(doors);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.62, 0.16),
    new THREE.MeshStandardMaterial({ map: createSignTexture(`ELEVATOR (${building.floors}F)`, '#0f4c81', '#fff') })
  );
  sign.position.set(0, 3.55, 0.42);
  g.add(sign);
  g.position.set(x, 0, z);
  scene.add(g);
  colliders.push({ minX: x - 1.4, maxX: x + 1.4, minZ: z - 0.5, maxZ: z + 0.5 });

  const nextFloor = (floorIdx + 1) % building.floors;
  const nextLabel = nextFloor === 0 ? 'Ground Floor' : `Floor ${nextFloor + 1}`;
  interactables.push({
    id: 'elevator_next',
    x,
    z: z + 1.8,
    radius: 3.4,
    label: `Elevator → ${nextLabel}`,
    type: 'floor',
    targetFloor: nextFloor,
  });
}

function addDeskRow(scene, rows, cols, startZ, color, colliders, interactables, withStudents = false, seed = 0) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.68 });
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = -((cols - 1) * 5.2) / 2 + c * 5.2;
      const tz = startZ + r * 3.8;
      const desk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.86, 1.3), mat);
      desk.position.set(tx, 0.43, tz);
      scene.add(desk);
      colliders.push({ minX: tx - 1.75, maxX: tx + 1.75, minZ: tz - 0.7, maxZ: tz + 0.7 });

      if (withStudents) {
        const s1 = createCharacterMesh({
          shirtColor: STUDENT_SHIRTS[(seed + r * 3 + c) % STUDENT_SHIRTS.length],
          pantsColor: '#1e293b',
        });
        s1.root.position.set(tx - 0.8, -0.22, tz + 0.95);
        s1.root.rotation.y = Math.PI;
        scene.add(s1.root);
        addCharacterInteraction(interactables, s1, tx - 0.8, tz + 0.95);
      }
    }
  }
}

function addBookshelf(scene, x, z, colliders) {
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5a36', roughness: 0.75 });
  const bookColors = ['#b83b2c', '#1d4ed8', '#047857', '#d97706', '#6d28d9', '#334155'];
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 0.65), woodMat);
  frame.position.y = 1.5;
  g.add(frame);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.44, 0.72),
        new THREE.MeshStandardMaterial({ color: bookColors[(row * 3 + i) % bookColors.length], roughness: 0.7 })
      );
      b.position.set(-1.8 + i * 0.4, 0.5 + row * 0.68, 0);
      g.add(b);
    }
  }
  g.position.set(x, 0, z);
  scene.add(g);
  colliders.push({ minX: x - 2.3, maxX: x + 2.3, minZ: z - 0.5, maxZ: z + 0.5 });
}

// Helper to build a 4-classroom academic floor (Rooms X01, X02, X03, X04) with studying students!
function buildFourClassroomFloor(scene, building, floorIdx, w, d, h, colliders, interactables, isHostel = false) {
  const partMat = new THREE.MeshStandardMaterial({ color: '#e6e0d5', roughness: 0.85 });
  const wallH = 3.6;

  // Vertical walls along corridor x = -3.2 and x = +3.2 (with open doorways into each room!)
  const segments = [
    // West corridor wall segments (doors at z = -7.5 and z = +6.5)
    [-3.2, -13.0, 0.3, 5.8],
    [-3.2, -0.5, 0.3, 8.6],
    [-3.2, 13.0, 0.3, 5.8],
    // East corridor wall segments
    [3.2, -13.0, 0.3, 5.8],
    [3.2, -0.5, 0.3, 8.6],
    [3.2, 13.0, 0.3, 5.8],
    // Divider separating North & South rooms on West & East wings
    [-10.1, 0, 13.8, 0.3],
    [10.1, 0, 13.8, 0.3],
  ];
  segments.forEach(([px, pz, sx, sz]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, wallH, sz), partMat);
    wall.position.set(px, wallH / 2, pz);
    scene.add(wall);
    colliders.push({ minX: px - sx / 2, maxX: px + sx / 2, minZ: pz - sz / 2, maxZ: pz + sz / 2, isWall: true });
  });

  const floorNum = floorIdx + 1;
  const rooms = [
    { cx: -10.2, cz: -8.0, num: `${floorNum}01`, doorX: -3.05, doorZ: -7.5, rotY: Math.PI / 2 },
    { cx: 10.2, cz: -8.0, num: `${floorNum}02`, doorX: 3.05, doorZ: -7.5, rotY: -Math.PI / 2 },
    { cx: -10.2, cz: 7.5, num: `${floorNum}03`, doorX: -3.05, doorZ: 6.5, rotY: Math.PI / 2 },
    { cx: 10.2, cz: 7.5, num: `${floorNum}04`, doorX: 3.05, doorZ: 6.5, rotY: -Math.PI / 2 },
  ];

  const deskColor = building.id === 'engineering' ? '#475569' : building.id === 'law' ? '#6b4226' : '#c89b6e';
  const deskMat = new THREE.MeshStandardMaterial({ color: deskColor, roughness: 0.7 });
  const bedMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.8 });
  const boardMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.85 });

  rooms.forEach((rm, idx) => {
    // Room plaque over doorway
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.72, 0.14),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(isHostel ? `ROOM ${rm.num}` : `CLASS ${rm.num}`, '#0f4c81', '#fff'),
      })
    );
    sign.position.set(rm.doorX, 3.35, rm.doorZ);
    sign.rotation.y = rm.rotY;
    scene.add(sign);

    if (isHostel) {
      // Twin beds + study desk + 2 students in each hostel room
      [-3.2, 3.2].forEach((ox) => {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 1.45), bedMat);
        bed.position.set(rm.cx + ox, 0.32, rm.cz - 2.6);
        scene.add(bed);
        colliders.push({
          minX: rm.cx + ox - 1.3, maxX: rm.cx + ox + 1.3,
          minZ: rm.cz - 3.35, maxZ: rm.cz - 1.85,
        });
      });
      const studyDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.82, 1.2), deskMat);
      studyDesk.position.set(rm.cx, 0.41, rm.cz + 2.2);
      scene.add(studyDesk);
      colliders.push({ minX: rm.cx - 1.6, maxX: rm.cx + 1.6, minZ: rm.cz + 1.55, maxZ: rm.cz + 2.85 });

      const stu = createCharacterMesh({ shirtColor: STUDENT_SHIRTS[(idx + floorIdx) % STUDENT_SHIRTS.length], pantsColor: '#1e293b' });
      stu.root.position.set(rm.cx, -0.2, rm.cz + 3.2);
      stu.root.rotation.y = Math.PI;
      scene.add(stu.root);
      addCharacterInteraction(interactables, stu, rm.cx, rm.cz + 3.2);
    } else {
      // Chalkboard on far side of classroom
      const board = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.6, 0.14), boardMat);
      board.position.set(rm.cx, 2.0, rm.cz - 5.2);
      scene.add(board);

      // Professor standing near front of alternating classrooms
      if (idx % 2 === 0) {
        const prof = createCharacterMesh({ name: 'Professor Mehta', shirtColor: '#334155', pantsColor: '#0f172a' });
        prof.root.position.set(rm.cx - 2.2, 0, rm.cz - 4.0);
        scene.add(prof.root);
        addCharacterInteraction(interactables, prof, rm.cx - 2.2, rm.cz - 4.0);
      }

      // 2 rows × 2 desks per classroom with seated students studying!
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const dx = rm.cx + (c === 0 ? -2.4 : 2.4);
          const dz = rm.cz - 1.0 + r * 3.4;
          const desk = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.82, 1.15), deskMat);
          desk.position.set(dx, 0.41, dz);
          scene.add(desk);
          colliders.push({ minX: dx - 1.5, maxX: dx + 1.5, minZ: dz - 0.6, maxZ: dz + 0.6 });

          // Two studying students at each desk
          [-0.7, 0.7].forEach((ox, si) => {
            const stu = createCharacterMesh({
              shirtColor: STUDENT_SHIRTS[(idx * 3 + r * 2 + c + si + floorIdx) % STUDENT_SHIRTS.length],
              pantsColor: '#1e293b',
            });
            stu.root.position.set(dx + ox, -0.22, dz + 0.85);
            stu.root.rotation.y = Math.PI;
            scene.add(stu.root);
            addCharacterInteraction(interactables, stu, dx + ox, dz + 0.85);
          });
        }
      }
    }
  });
}

// Helper to build GIANT 200-seat SVH auditorium hall on both floors!
function buildGiantSVHHall(scene, floorIdx, colliders, interactables) {
  const w = 44;
  const d = 38;
  const h = 6.8;

  // Massive stage at the north end
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(28, 1.0, 6.2),
    new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.7 })
  );
  stage.position.set(0, 0.5, -14.2);
  scene.add(stage);
  colliders.push({ minX: -14, maxX: 14, minZ: -17.5, maxZ: -11.0 });

  // Huge projection screen
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(16, 4.2, 0.2),
    new THREE.MeshStandardMaterial({
      map: createSignTexture(
        floorIdx === 0 ? 'SVH HALL A — 200 SEATS' : 'SVH HALL B — 200 SEATS',
        '#1e3a5f',
        '#fff',
        'SWAMI VIVEKANANDA HALL • IILM'
      ),
    })
  );
  screen.position.set(0, 3.8, -18.5);
  scene.add(screen);

  // Lecturer on stage
  const speaker = createCharacterMesh({ name: 'Professor Arora', shirtColor: '#1e293b', pantsColor: '#0f172a' });
  speaker.root.position.set(0, 1.0, -13.0);
  scene.add(speaker.root);
  addCharacterInteraction(interactables, speaker, 0, -13.0);

  // 10 rows × 20 seats = EXACTLY 200 SEATS via InstancedMesh (smooth 60fps!)
  const seatRows = 10;
  const seatCols = 20;
  const totalSeats = seatRows * seatCols;
  const seatGeo = new THREE.BoxGeometry(0.95, 0.65, 0.9);
  const seatMat = new THREE.MeshStandardMaterial({ color: floorIdx === 0 ? '#991b1b' : '#1e40af', roughness: 0.65 });
  const seats = new THREE.InstancedMesh(seatGeo, seatMat, totalSeats);
  const dummy = new THREE.Object3D();

  let idx = 0;
  for (let r = 0; r < seatRows; r++) {
    const z = -7.5 + r * 2.0;
    const tierY = r * 0.08;
    for (let c = 0; c < seatCols; c++) {
      // Leave central aisle gap between col 9 and 10
      const sideOffset = c < 10 ? -1.4 : 1.4;
      const x = -14.2 + c * 1.48 + sideOffset;
      dummy.position.set(x, 0.34 + tierY, z);
      dummy.updateMatrix();
      seats.setMatrixAt(idx++, dummy.matrix);

      // Populate ~36 students seated across the 200-seat hall!
      if ((r * 7 + c * 3) % 5 === 0) {
        const stu = createCharacterMesh({
          shirtColor: STUDENT_SHIRTS[(r + c) % STUDENT_SHIRTS.length],
          pantsColor: '#1e293b',
        });
        stu.root.position.set(x, 0.1 + tierY, z + 0.05);
        stu.root.rotation.y = Math.PI;
        scene.add(stu.root);
        addCharacterInteraction(interactables, stu, x, z + 0.05);
      }
    }
  }
  seats.instanceMatrix.needsUpdate = true;
  scene.add(seats);

  return { w, d, h };
}

export function buildBuildingInterior(building, floorIdx = 0) {
  const scene = new THREE.Scene();
  const colliders = [];
  const interactables = [];
  const fans = [];

  const isFourClass =
    (building.floors >= 3 && !(building.id === 'commons' && floorIdx === 0) && !(building.id === 'pgdm' && floorIdx === 0));
  const isSVH = building.id === 'svh';

  const w = isSVH ? 44 : isFourClass ? 34 : 24;
  const d = isSVH ? 38 : isFourClass ? 32 : 26;
  const h = isSVH ? 6.8 : 5.0;

  const wallColors = ['#f4f1ea', '#eef2f6', '#f7f3eb', '#edf2f0'];
  const floorTex = createInteriorTileTexture();
  scene.background = new THREE.Color(wallColors[floorIdx % wallColors.length]);
  buildRoomShell(
    scene,
    w,
    d,
    h,
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.48 }),
    wallColors[floorIdx % wallColors.length]
  );

  // Header sign displaying Building & Floor
  const floorText = building.floorLabels[floorIdx] || `Floor ${floorIdx + 1}`;
  if (!isSVH) {
    const headerSign = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 1.35, 0.2),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(building.name.toUpperCase(), '#8b1e1b', '#fff', floorText.toUpperCase()),
      })
    );
    headerSign.position.set(0, 4.05, -d / 2 + 0.3);
    scene.add(headerSign);
  }

  fans.push(addCeilingFan(scene, -w * 0.25, h - 0.8, -d * 0.15));
  fans.push(addCeilingFan(scene, w * 0.25, h - 0.8, -d * 0.15));
  fans.push(addCeilingFan(scene, 0, h - 0.8, d * 0.25));

  if (building.id === 'commons' && floorIdx === 0) {
    // Ground floor: Central Library with bag racks
    const runner = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 21),
      new THREE.MeshStandardMaterial({ color: '#4f8a58', roughness: 0.92 })
    );
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.02, 1);
    scene.add(runner);

    const partMat = new THREE.MeshStandardMaterial({ color: '#f0ece4', roughness: 0.85 });
    const lp = new THREE.Mesh(new THREE.BoxGeometry(9.4, h, 0.35), partMat);
    lp.position.set(-7.3, h / 2, 5.5);
    scene.add(lp);
    colliders.push({ minX: -12, maxX: -2.6, minZ: 5.2, maxZ: 5.8, isWall: true });

    const rp = new THREE.Mesh(new THREE.BoxGeometry(9.4, h, 0.35), partMat);
    rp.position.set(7.3, h / 2, 5.5);
    scene.add(rp);
    colliders.push({ minX: 2.6, maxX: 12, minZ: 5.2, maxZ: 5.8, isWall: true });

    const rackMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 });
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 5.8), rackMat);
    rack.position.set(11.1, 1.6, 9.2);
    scene.add(rack);
    const bagColors = ['#1d4ed8', '#b91c1c', '#1e293b', '#047857', '#d97706'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const bag = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.68, 0.58),
          new THREE.MeshStandardMaterial({ color: bagColors[(r + c) % bagColors.length] })
        );
        bag.position.set(10.55, 0.7 + r * 0.95, 7.0 + c * 1.1);
        scene.add(bag);
      }
    }

    [-8.0, 8.0].forEach((sx) => [-8.0, -3.5, 1.0].forEach((sz) => addBookshelf(scene, sx, sz, colliders)));
    addDeskRow(scene, 2, 2, -5.8, '#d4a373', colliders, interactables, true, 1);

    const libNpc = createCharacterMesh({ name: 'Librarian Sharma', hairStyle: 'short', shirtColor: '#0f766e', pantsColor: '#1e293b' });
    libNpc.root.position.set(0, 0, -9.8);
    scene.add(libNpc.root);
    interactables.push({
      id: 'lib_npc',
      x: 0,
      z: -9.8,
      radius: 3.4,
      label: 'Talk to Librarian Sharma',
      type: 'dialogue',
      speaker: 'Librarian Sharma',
      text: 'Welcome to the IILM Central Library! Take the elevator upstairs to visit 4 classrooms on Floor 2 and Floor 3.',
    });
  } else if (building.id === 'admin') {
    const glassMat = new THREE.MeshStandardMaterial({ color: '#93c5fd', transparent: true, opacity: 0.34, roughness: 0.15 });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });
    const deskMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.65 });
    [-7.4, 7.4].forEach((cx) => {
      [-6.2, 1.2].forEach((cz) => {
        const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 5.0), glassMat);
        glassWall.position.set(cx > 0 ? cx - 2.6 : cx + 2.6, 1.7, cz);
        scene.add(glassWall);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 5.0), frameMat);
        topBar.position.set(cx > 0 ? cx - 2.6 : cx + 2.6, 3.4, cz);
        scene.add(topBar);
        const dsk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.1), deskMat);
        dsk.position.set(cx, 0.45, cz);
        scene.add(dsk);
      });
    });
    const deanDesk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.4), deskMat);
    deanDesk.position.set(0, 0.5, -9.5);
    scene.add(deanDesk);
    colliders.push({ minX: -2.2, maxX: 2.2, minZ: -10.2, maxZ: -8.8 });

    const deanName = floorIdx === 0 ? 'Receptionist Nandini' : 'Dean Verma';
    const dean = createCharacterMesh({ name: deanName, hairStyle: floorIdx === 0 ? 'long' : 'short', shirtColor: '#475569', pantsColor: '#0f172a' });
    dean.root.position.set(0, 0, -7.8);
    scene.add(dean.root);
    interactables.push({
      id: 'dean_npc',
      x: 0,
      z: -7.8,
      radius: 3.4,
      label: `Talk to ${deanName}`,
      type: 'dialogue',
      speaker: deanName,
      text:
        floorIdx === 0
          ? 'Ground floor houses the faculty cabins and admissions desk. Take the elevator up to 2F for the Dean & Registrar offices!'
          : 'Welcome to the Executive Offices on the 2nd Floor of the Admin Block!',
    });
  } else if (building.id === 'pgdm' && floorIdx === 0) {
    const matDark = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.65 });
    const matAccent = new THREE.MeshStandardMaterial({ color: '#b83b2c', roughness: 0.5 });
    for (let i = 0; i < 4; i++) {
      const tm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.5), matDark);
      tm.position.set(-7.5 + i * 2.5, 0.22, -6.5);
      scene.add(tm);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.2), matAccent);
      handle.position.set(-7.5 + i * 2.5, 0.8, -7.6);
      scene.add(handle);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 2.6), matAccent);
    bench.position.set(5.5, 0.3, -4.5);
    scene.add(bench);
    addDeskRow(scene, 1, 2, 1.5, '#64748b', colliders, interactables, true, 4);
  } else if (building.id === 'cafeteria') {
    // Serving counter + 2 serving staff behind it!
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(14, 1.15, 1.6),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.6 })
    );
    counter.position.set(0, 0.58, -8.5);
    scene.add(counter);
    colliders.push({ minX: -7, maxX: 7, minZ: -9.4, maxZ: -7.6 });

    const staffNames = ['Amit (Cafeteria Staff)', 'Kabir (Cafeteria/Mess)', 'Pooja (Cafeteria Staff)'];
    [-3.6, 0, 3.6].forEach((sx, i) => {
      const staff = createCharacterMesh({
        name: staffNames[i],
        hairStyle: i === 2 ? 'long' : 'short',
        shirtColor: i === 1 ? '#f59e0b' : '#ffffff',
        pantsColor: '#1e293b',
      });
      staff.root.position.set(sx, 0, -10.2);
      scene.add(staff.root);
      addCharacterInteraction(interactables, staff, sx, -10.2);
    });

    // Weekly Mess Menu board on the East wall!
    const menuBoard = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 4.4, 0.18),
      new THREE.MeshStandardMaterial({ map: createMessMenuTexture() })
    );
    menuBoard.rotation.y = -Math.PI / 2;
    menuBoard.position.set(w / 2 - 0.35, 2.65, -2.5);
    scene.add(menuBoard);

    interactables.push({
      id: 'mess_menu',
      x: w / 2 - 2.4,
      z: -2.5,
      radius: 4.0,
      label: 'View Weekly Mess Menu (Mon–Sun)',
      type: 'dialogue',
      speaker: 'Cafeteria/Mess — Weekly Menu',
      text:
        'MON: Aloo Paratha | Rajma Chawal | Samosa & Chai | Paneer Butter  •  ' +
        'TUE: Poha & Jalebi | Chole Pulao | Bread Pakora | Mix Veg  •  ' +
        'WED: Idli Sambar | Kadhi Pakora | Veg Puff | Kadhai Paneer  •  ' +
        'THU: Puri Bhaji | Dal Makhani | Maggi & Chai | Aloo Gobhi  •  ' +
        'FRI: Masala Dosa | Veg Biryani | Spring Roll | Matar Paneer  •  ' +
        'SAT: Chole Bhature | Khichdi | Sandwich | Malai Kofta  •  ' +
        'SUN: Pancakes | Special Thali | Momos | Veg Pulao & Kheer.',
    });

    // Dining tables with students eating!
    addDeskRow(scene, 2, 3, -3.2, '#d4a373', colliders, interactables, true, 2);
  } else if (building.id === 'svh') {
    buildGiantSVHHall(scene, floorIdx, colliders, interactables);
  } else if (building.id === 'admission') {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(8, 1.05, 1.5),
      new THREE.MeshStandardMaterial({ color: '#8b1e1b', roughness: 0.55 })
    );
    desk.position.set(0, 0.52, -7.8);
    scene.add(desk);
    colliders.push({ minX: -4, maxX: 4, minZ: -8.6, maxZ: -7.0 });
    addDeskRow(scene, 2, 2, -2.5, '#cbd5e1', colliders, interactables, true, 0);
  } else if (isFourClass) {
    // 4 full classrooms / rooms per floor with studying students!
    buildFourClassroomFloor(scene, building, floorIdx, w, d, h, colliders, interactables, building.id === 'hostel');
  } else {
    addDeskRow(scene, 2, 2, -5.0, '#d4a373', colliders, interactables, true, floorIdx);
  }

  addElevatorKiosk(scene, -w / 2 + 3.2, d / 2 - 2.8, building, floorIdx, interactables, colliders);
  addExitDoor(scene, d / 2 - 0.5, building.exitSpawn, building.name, interactables);

  return {
    scene,
    colliders,
    interactables,
    fans,
    building,
    floorIdx,
    ceilingY: h,
    bounds: { minX: -w / 2 + 1, maxX: w / 2 - 1, minZ: -d / 2 + 1, maxZ: d / 2 - 1 },
  };
}

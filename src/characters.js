import * as THREE from 'three';

const sphereGeometry = new THREE.SphereGeometry(1, 24, 18);
const capsuleGeometry = new THREE.CapsuleGeometry(1, 1, 5, 16);
const hairCapGeometry = new THREE.SphereGeometry(1, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
const neckGeometry = new THREE.CylinderGeometry(0.085, 0.1, 0.2, 16);
const mouthGeometry = new THREE.TorusGeometry(0.043, 0.008, 6, 18, Math.PI);
const collarGeometry = new THREE.TorusGeometry(0.105, 0.022, 8, 20);
const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.38 });
const irisMat = new THREE.MeshStandardMaterial({ color: '#5b3525', roughness: 0.42 });
const pupilMat = new THREE.MeshStandardMaterial({ color: '#191513', roughness: 0.32 });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#59332b', roughness: 0.72 });
const hairStyles = ['short', 'curly', 'long', 'bob'];
const firstNames = ['Aarav', 'Anaya', 'Dev', 'Diya', 'Ishaan', 'Kavya', 'Kabir', 'Meera', 'Rohan', 'Sana', 'Vihaan', 'Zoya'];
const lastNames = ['Sharma', 'Verma', 'Singh', 'Kapoor', 'Patel', 'Rao', 'Mehta', 'Nair', 'Malhotra', 'Das', 'Bose', 'Khan'];
let generatedCharacterCount = 0;

export const PLAYER_AVATARS = [
  {
    id: 'aarav',
    name: 'Aarav',
    gender: 'Male',
    shirtColor: '#2563a8',
    pantsColor: '#29374a',
    skinColor: '#d49a6a',
    hairColor: '#302019',
    hairStyle: 'short',
    bodyShape: 'broad',
    backpackColor: '#b83b2c',
  },
  {
    id: 'kabir',
    name: 'Kabir',
    gender: 'Male',
    shirtColor: '#d97742',
    pantsColor: '#334155',
    skinColor: '#a96f4d',
    hairColor: '#201915',
    hairStyle: 'curly',
    bodyShape: 'average',
    backpackColor: '#1e293b',
  },
  {
    id: 'maya',
    name: 'Maya',
    gender: 'Female',
    shirtColor: '#178b84',
    pantsColor: '#344d69',
    skinColor: '#c98963',
    hairColor: '#3a241b',
    hairStyle: 'long',
    bodyShape: 'slim',
    backpackColor: '#7c3aed',
  },
  {
    id: 'anaya',
    name: 'Anaya',
    gender: 'Female',
    shirtColor: '#bd5579',
    pantsColor: '#3b4664',
    skinColor: '#e0aa7d',
    hairColor: '#71391f',
    hairStyle: 'bob',
    bodyShape: 'slim',
    backpackColor: '#be185d',
  },
];

function generatedName(index) {
  const pairCount = firstNames.length * lastNames.length;
  const pairIndex = index % pairCount;
  const suffix = Math.floor(index / pairCount);
  const first = firstNames[pairIndex % firstNames.length];
  const last = lastNames[Math.floor(pairIndex / firstNames.length)];
  return `${first} ${last}${suffix ? ` ${suffix + 1}` : ''}`;
}

// Smooth, softly proportioned characters that stay lightweight enough for busy rooms.
export function createCharacterMesh(options = {}) {
  const characterIndex = generatedCharacterCount++;
  const {
    name = generatedName(characterIndex),
    shirtColor = '#c23f2f',
    pantsColor = '#273447',
    skinColor = '#d49a6a',
    hairColor = '#1e1b18',
    hairStyle = hairStyles[characterIndex % hairStyles.length],
    bodyShape = 'average',
    hasBackpack = false,
    backpackColor = '#1e293b',
  } = options;
  const root = new THREE.Group();
  root.name = name;
  root.userData.characterName = name;
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.91;
  root.add(upperBody);

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.68 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.76 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#20232a', roughness: 0.58 });

  function addPart(geometry, material, position, scale, parent = root, castShadow = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = castShadow;
    parent.add(mesh);
    return mesh;
  }

  const shoulderScale = bodyShape === 'broad' ? 1.1 : bodyShape === 'slim' ? 0.92 : 1;
  const torso = addPart(sphereGeometry, shirtMat, [0, 0.34, 0], [0.34 * shoulderScale, 0.45, 0.22], upperBody);
  addPart(sphereGeometry, pantsMat, [0, 0.91, 0], [0.29, 0.18, 0.2]);
  addPart(neckGeometry, skinMat, [0, 0.77, 0], [1, 1, 1], upperBody);

  const collar = addPart(collarGeometry, shirtMat, [0, 0.73, 0], [1, 1, 1], upperBody, false);
  collar.rotation.x = Math.PI / 2;

  if (hasBackpack) {
    const backpackMat = new THREE.MeshStandardMaterial({ color: backpackColor, roughness: 0.72 });
    addPart(sphereGeometry, backpackMat, [0, 1.25, -0.25], [0.24, 0.3, 0.14]);
    addPart(sphereGeometry, backpackMat, [0, 1.12, -0.38], [0.16, 0.1, 0.045]);
  }

  addPart(sphereGeometry, skinMat, [0, 1.03, 0], [0.235, 0.265, 0.225], upperBody);
  addPart(hairCapGeometry, hairMat, [0, 1.105, -0.015], [0.246, 0.235, 0.238], upperBody);
  if (hairStyle === 'curly') {
    [[-0.13, 1.21, 0.015], [0, 1.24, 0.02], [0.13, 1.21, 0.015], [-0.07, 1.25, -0.06], [0.07, 1.25, -0.06]]
      .forEach(([x, y, z]) => addPart(sphereGeometry, hairMat, [x, y, z], [0.075, 0.07, 0.075], upperBody));
  } else if (hairStyle === 'long' || hairStyle === 'bob') {
    const isLong = hairStyle === 'long';
    addPart(
      sphereGeometry,
      hairMat,
      [0, isLong ? 0.88 : 0.98, -0.105],
      [0.228, isLong ? 0.32 : 0.22, 0.14],
      upperBody
    );
    [-1, 1].forEach((side) => {
      addPart(
        capsuleGeometry,
        hairMat,
        [side * 0.205, isLong ? 0.76 : 0.94, -0.015],
        [0.055, isLong ? 0.18 : 0.095, 0.065],
        upperBody
      );
    });
  } else {
    addPart(sphereGeometry, hairMat, [0, 1.22, 0.075], [0.15, 0.075, 0.13], upperBody);
  }
  [-1, 1].forEach((side) => {
    if (hairStyle === 'short' || hairStyle === 'curly') {
      addPart(capsuleGeometry, hairMat, [side * 0.205, 0.97, -0.025], [0.05, 0.065, 0.055], upperBody);
    }
    addPart(sphereGeometry, skinMat, [side * 0.23, 1.03, -0.005], [0.052, 0.07, 0.042], upperBody);
  });

  [-1, 1].forEach((side) => {
    addPart(sphereGeometry, eyeWhiteMat, [side * 0.082, 1.055, 0.198], [0.037, 0.043, 0.021], upperBody, false);
    addPart(sphereGeometry, irisMat, [side * 0.082, 1.055, 0.216], [0.021, 0.026, 0.012], upperBody, false);
    addPart(sphereGeometry, pupilMat, [side * 0.082, 1.055, 0.226], [0.011, 0.015, 0.008], upperBody, false);
    addPart(sphereGeometry, hairMat, [side * 0.082, 1.115, 0.198], [0.052, 0.013, 0.016], upperBody, false);
  });
  addPart(sphereGeometry, skinMat, [0, 1.0, 0.222], [0.03, 0.04, 0.035], upperBody, false);
  const smile = addPart(mouthGeometry, mouthMat, [0, 0.94, 0.214], [1, 1, 1], upperBody, false);
  smile.rotation.x = Math.PI / 2;

  function createArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3 * shoulderScale, 0.62, 0);
    addPart(capsuleGeometry, shirtMat, [0, -0.12, 0], [0.11, 0.12, 0.11], pivot);
    addPart(capsuleGeometry, skinMat, [0, -0.41, 0], [0.078, 0.14, 0.078], pivot);
    addPart(sphereGeometry, skinMat, [0, -0.6, 0.015], [0.085, 0.095, 0.08], pivot);
    upperBody.add(pivot);
    return pivot;
  }

  function createLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.15, 0.91, 0);
    addPart(capsuleGeometry, pantsMat, [0, -0.2, 0], [0.12, 0.15, 0.125], pivot);
    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.4;
    addPart(capsuleGeometry, pantsMat, [0, -0.2, 0], [0.092, 0.15, 0.095], kneePivot);
    addPart(sphereGeometry, shoeMat, [0, -0.44, 0.065], [0.15, 0.045, 0.25], kneePivot);
    addPart(sphereGeometry, shoeMat, [0, -0.38, 0.075], [0.14, 0.09, 0.23], kneePivot);
    pivot.add(kneePivot);
    root.add(pivot);
    return { pivot, kneePivot };
  }

  const leftArmPivot = createArm(-1);
  const rightArmPivot = createArm(1);
  const { pivot: leftLegPivot, kneePivot: leftKneePivot } = createLeg(-1);
  const { pivot: rightLegPivot, kneePivot: rightKneePivot } = createLeg(1);
  let ridingMotorbike = false;

  function setMotorbikePose(isRiding) {
    ridingMotorbike = isRiding;
    upperBody.rotation.x = isRiding ? -0.14 : 0;
    if (isRiding) {
      leftArmPivot.rotation.x = -0.78;
      rightArmPivot.rotation.x = -0.78;
      leftLegPivot.rotation.x = -1.12;
      rightLegPivot.rotation.x = -1.12;
      leftLegPivot.rotation.z = -0.16;
      rightLegPivot.rotation.z = 0.16;
      leftKneePivot.rotation.x = 0.48;
      rightKneePivot.rotation.x = 0.48;
      leftKneePivot.rotation.z = 0.08;
      rightKneePivot.rotation.z = -0.08;
    } else {
      leftArmPivot.rotation.set(0, 0, 0);
      rightArmPivot.rotation.set(0, 0, 0);
      leftLegPivot.rotation.set(0, 0, 0);
      rightLegPivot.rotation.set(0, 0, 0);
      leftKneePivot.rotation.set(0, 0, 0);
      rightKneePivot.rotation.set(0, 0, 0);
      torso.position.y = 0.34;
    }
  }

  // Optional floating yellow quest marker (`!` diamond)
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#d97706',
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  marker.position.y = 2.65;
  marker.visible = false;
  root.add(marker);

  return {
    root,
    name,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    setMotorbikePose,
    marker,
    animate(speedRatio, time) {
      if (ridingMotorbike) {
        torso.position.y = 0.34;
      } else if (speedRatio > 0.05) {
        const freq = 9 + speedRatio * 5;
        const amp = 0.55 * Math.min(1.2, speedRatio);
        const s = Math.sin(time * freq) * amp;
        leftLegPivot.rotation.x = s;
        rightLegPivot.rotation.x = -s;
        leftKneePivot.rotation.x = Math.max(0, -s) * 0.45;
        rightKneePivot.rotation.x = Math.max(0, s) * 0.45;
        leftArmPivot.rotation.x = -s * 0.8;
        rightArmPivot.rotation.x = s * 0.8;
        torso.position.y = 0.34 + Math.abs(Math.cos(time * freq)) * 0.035;
      } else {
        leftLegPivot.rotation.x *= 0.82;
        rightLegPivot.rotation.x *= 0.82;
        leftKneePivot.rotation.x *= 0.82;
        rightKneePivot.rotation.x *= 0.82;
        leftArmPivot.rotation.x *= 0.82;
        rightArmPivot.rotation.x *= 0.82;
        torso.position.y = THREE.MathUtils.damp(torso.position.y, 0.34, 12, 1 / 60);
      }
      if (marker.visible) {
        marker.position.y = 2.68 + Math.sin(time * 4) * 0.12;
        marker.rotation.y = time * 2.2;
      }
    },
  };
}

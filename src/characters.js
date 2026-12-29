import * as THREE from 'three';

// Builds stylized low-poly 3D student/faculty characters (matching the GCET video!)
export function createCharacterMesh({
  shirtColor = '#c23f2f',
  pantsColor = '#273447',
  skinColor = '#d49a6a',
  hairColor = '#1e1b18',
  hasBackpack = false,
  backpackColor = '#1e293b',
} = {}) {
  const root = new THREE.Group();

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.8 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 0.34), shirtMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  root.add(torso);

  // Backpack (player + some students, just like the video!)
  if (hasBackpack) {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.56, 0.24),
      new THREE.MeshStandardMaterial({ color: backpackColor, roughness: 0.75 })
    );
    pack.position.set(0, 1.25, -0.26);
    pack.castShadow = true;
    root.add(pack);
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  head.position.y = 1.88;
  head.castShadow = true;
  root.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.set(0, 1.92, -0.02);
  root.add(hair);

  // Limbs with pivot groups for clean walk/run swing
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.42, 1.56, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), shirtMat);
  leftArm.position.y = -0.28;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.42, 1.56, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), shirtMat);
  rightArm.position.y = -0.28;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  root.add(rightArmPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.16, 0.86, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), pantsMat);
  leftLeg.position.y = -0.36;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), shoeMat);
  leftShoe.position.set(0, -0.78, 0.05);
  leftLegPivot.add(leftLeg, leftShoe);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.16, 0.86, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), pantsMat);
  rightLeg.position.y = -0.36;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), shoeMat);
  rightShoe.position.set(0, -0.78, 0.05);
  rightLegPivot.add(rightLeg, rightShoe);
  root.add(rightLegPivot);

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
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    marker,
    animate(speedRatio, time) {
      if (speedRatio > 0.05) {
        const freq = 9 + speedRatio * 5;
        const amp = 0.55 * Math.min(1.2, speedRatio);
        const s = Math.sin(time * freq) * amp;
        leftLegPivot.rotation.x = s;
        rightLegPivot.rotation.x = -s;
        leftArmPivot.rotation.x = -s * 0.8;
        rightArmPivot.rotation.x = s * 0.8;
        root.children[0].position.y = 1.24 + Math.abs(Math.cos(time * freq)) * 0.04;
      } else {
        leftLegPivot.rotation.x *= 0.82;
        rightLegPivot.rotation.x *= 0.82;
        leftArmPivot.rotation.x *= 0.82;
        rightArmPivot.rotation.x *= 0.82;
      }
      if (marker.visible) {
        marker.position.y = 2.68 + Math.sin(time * 4) * 0.12;
        marker.rotation.y = time * 2.2;
      }
    },
  };
}

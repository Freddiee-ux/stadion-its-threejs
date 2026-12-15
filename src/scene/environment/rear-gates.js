export function addRearGates({ THREE, group, trackGeo, trackMat }) {
  const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfd8c8, roughness: 0.88, metalness: 0 }));
  const pillarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8c4ba, roughness: 0.85, metalness: 0 }));
  const ventBackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c363e, roughness: 0.95, metalness: 0 }));
  const blueGateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4e8fc4, roughness: 0.46, metalness: 0.35 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x355f85, roughness: 0.45, metalness: 0.45 }));

  const addBox = (parent, w, h, d, x, y, z, mat, isCollider = false) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (isCollider) mesh.userData.walkCollider = true;
    parent.add(mesh);
    return mesh;
  };

  const gateZ = -8.4;

  for (const side of [-1, 1]) {
    const sideGroup = new THREE.Group();
    sideGroup.name = side === 1 ? 'GerbangSampingKanan' : 'GerbangSampingKiri';

    // 1. Connecting perimeter wall from |x| = 19.55 to 22.85 (width 3.3, height 2.25, depth 0.28)
    addBox(sideGroup, 3.3, 2.25, 0.28, side * 21.2, 1.125, gateZ, wallMat, true);
    addBox(sideGroup, 3.35, 0.10, 0.34, side * 21.2, 2.28, gateZ, pillarMat);

    // Square vent block (roster) centered around |x| = 21.8, y = 1.82
    const ventGroup = new THREE.Group();
    ventGroup.position.set(side * 21.8, 1.82, gateZ);
    addBox(ventGroup, 0.40, 0.40, 0.29, 0, 0, 0, ventBackMat);
    addBox(ventGroup, 0.44, 0.04, 0.32, 0, 0.20, 0, darkSteelMat);
    addBox(ventGroup, 0.44, 0.04, 0.32, 0, -0.20, 0, darkSteelMat);
    addBox(ventGroup, 0.04, 0.44, 0.32, -0.20, 0, 0, darkSteelMat);
    addBox(ventGroup, 0.04, 0.44, 0.32, 0.20, 0, 0, darkSteelMat);
    for (const rotZ of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.50, 0.31)), darkSteelMat);
      bar.rotation.z = rotZ;
      bar.castShadow = true;
      bar.receiveShadow = true;
      ventGroup.add(bar);
    }
    sideGroup.add(ventGroup);

    // 2. Inner gate pillar at |x| = 23.0 and outer gate pillar at |x| = 27.0
    for (const px of [23.0, 27.0]) {
      addBox(sideGroup, 0.38, 2.38, 0.38, side * px, 1.19, gateZ, pillarMat, true);
      addBox(sideGroup, 0.44, 0.08, 0.44, side * px, 2.42, gateZ, pillarMat);
    }

    // 3. Blue double-leaf steel gate swung open inward (+Z) by 1.38 rad (~79 deg)
    const leafW = 1.74;
    const leafH = 2.15;
    const leafBottomY = 0.07;
    const leafCenterY = leafBottomY + leafH * 0.5;
    const frameT = 0.06;

    const leafSpecs = [
      { hingeX: side * 23.22, dirX: side },
      { hingeX: side * 26.78, dirX: -side }
    ];

    for (const { hingeX, dirX } of leafSpecs) {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0, gateZ);
      pivot.rotation.y = -dirX * 1.38;

      const cx = dirX * (leafW * 0.5);

      // Outer rectangular steel frame
      addBox(pivot, leafW, frameT, 0.06, cx, leafBottomY + frameT * 0.5, 0, blueGateMat);
      addBox(pivot, leafW, frameT, 0.06, cx, leafBottomY + leafH - frameT * 0.5, 0, blueGateMat);
      addBox(pivot, frameT, leafH, 0.06, cx - leafW * 0.5 + frameT * 0.5, leafCenterY, 0, blueGateMat);
      addBox(pivot, frameT, leafH, 0.06, cx + leafW * 0.5 - frameT * 0.5, leafCenterY, 0, blueGateMat);

      // Middle horizontal rail at y = 1.12
      addBox(pivot, leafW - frameT * 2, frameT, 0.055, cx, 1.12, 0, blueGateMat);

      // Lower solid blue metal panel (y = 0.09 to 1.12)
      addBox(pivot, leafW - frameT * 2, 1.03, 0.03, cx, 0.605, 0, blueGateMat);

      // Upper open trellis section (y = 1.12 to 2.18) with 6 evenly spaced vertical bars
      const barCount = 6;
      const innerSpan = leafW - frameT * 2;
      for (let b = 1; b <= barCount; b++) {
        const bx = cx - innerSpan * 0.5 + (b / (barCount + 1)) * innerSpan;
        addBox(pivot, 0.035, 1.04, 0.035, bx, 1.65, 0, blueGateMat);
      }

      // Subtle diagonal brace bar in upper trellis
      const diag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 1.82, 0.03)), blueGateMat);
      diag.position.set(cx, 1.65, 0);
      diag.rotation.z = dirX * 0.98;
      diag.castShadow = true;
      diag.receiveShadow = true;
      pivot.add(diag);

      // Hinges at pillar edge
      for (const hy of [0.42, 1.82]) {
        const hinge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8)), darkSteelMat);
        hinge.position.set(0, hy, 0);
        hinge.castShadow = true;
        hinge.receiveShadow = true;
        pivot.add(hinge);
      }

      // Invisible collider box for the open gate leaf
      const leafCollider = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, leafH, 0.14)), blueGateMat);
      leafCollider.position.set(cx, leafCenterY, 0);
      leafCollider.visible = false;
      leafCollider.userData.walkCollider = true;
      pivot.add(leafCollider);

      sideGroup.add(pivot);
    }

    // 4. Short outer wall continuation stub from |x| = 27.18 to 28.8 (width 1.62, height 2.25, depth 0.28)
    addBox(sideGroup, 1.62, 2.25, 0.28, side * 27.99, 1.125, gateZ, wallMat, true);
    addBox(sideGroup, 1.67, 0.10, 0.34, side * 27.99, 2.28, gateZ, pillarMat);

    group.add(sideGroup);
  }
}

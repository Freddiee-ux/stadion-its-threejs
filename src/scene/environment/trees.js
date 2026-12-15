export function addTrees({ THREE, group, trackGeo, trackMat, makeCanvasTex, mulberry32 }) {
  const rand = mulberry32(20261212);
  const barkTex = makeCanvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#5a4332';
    g.fillRect(0, 0, w, h);
    const r = mulberry32(101);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(42,29,20,0.42)' : 'rgba(110,85,63,0.3)';
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 18 + r() * 45);
    }
  });

  const foliageTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    const r = mulberry32(202);
    for (let i = 0; i < 650; i++) {
      const v = 175 + Math.floor(r() * 80);
      g.fillStyle = `rgba(${v - 18}, ${v}, ${v - 28}, 0.38)`;
      g.beginPath();
      g.arc(r() * w, r() * h, 4 + r() * 10, 0, Math.PI * 2);
      g.fill();
    }
  });
  // --- 2. Multi-Species Procedural Forest (InstancedMesh) ---
  // Pusat oval lintasan: (-1.8, 60.5), outer X: -83.8..80.2, Z: 17.5..103.5
  const trackCenterX = -1.8;
  const trackCenterZ = 60.5;

  function jitterIcosahedron(radius, seed) {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    const r = mulberry32(seed);
    const cache = new Map();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
      let scale = cache.get(key);
      if (scale === undefined) {
        scale = 0.84 + r() * 0.32;
        cache.set(key, scale);
      }
      pos.setXYZ(i, x * scale, y * scale * 0.82, z * scale);
    }
    geo.computeVertexNormals();
    return trackGeo(geo);
  }

  const trackHalfStraight = 39.0;
  const trackRadius = 43.0;

  function distanceOutsideTrack(x, z) {
    const cx = Math.max(trackCenterX - trackHalfStraight, Math.min(trackCenterX + trackHalfStraight, x));
    return Math.hypot(x - cx, z - trackCenterZ) - trackRadius;
  }

  function pointOnStadiumRing(t, offset) {
    const r = trackRadius + offset;
    const straightLen = trackHalfStraight * 2;
    const arcLen = Math.PI * r;
    const total = straightLen * 2 + arcLen * 2;
    let d = ((t % 1) + 1) % 1 * total;

    if (d < straightLen) {
      return [trackCenterX - trackHalfStraight + d, trackCenterZ - r];
    }
    d -= straightLen;
    if (d < arcLen) {
      const a = -Math.PI * 0.5 + (d / arcLen) * Math.PI;
      return [trackCenterX + trackHalfStraight + Math.cos(a) * r, trackCenterZ + Math.sin(a) * r];
    }
    d -= arcLen;
    if (d < straightLen) {
      return [trackCenterX + trackHalfStraight - d, trackCenterZ + r];
    }
    d -= straightLen;
    const a = Math.PI * 0.5 + (d / arcLen) * Math.PI;
    return [trackCenterX - trackHalfStraight + Math.cos(a) * r, trackCenterZ + Math.sin(a) * r];
  }

  function isClearOfStadium(x, z, minClearance = 7.0) {
    // Hindari area tribun & plaza depan/belakang
    if (x > -33.5 && x < 33.5 && z > -33.0 && z < 21.0) return false;
    // Hindari jalur pagar jaring sayap utara
    if (Math.abs(z + 8.4) < 2.2 && x > -43.0 && x < 39.5) return false;
    if ((Math.abs(x + 40.8) < 2.2 || Math.abs(x - 37.2) < 2.2) && z > -10.5 && z < 14.5) return false;
    // Hindari celah di depan podium papan skor seberang
    if (x > -7.5 && x < 4.0 && z > 98 && z < 111) return false;
    // Pastikan di luar lintasan kapsul sebenarnya + margin aman untuk kanopi
    return distanceOutsideTrack(x, z) >= minClearance;
  }

  // 2a. Pohon Berdaun Lebar (Trembesi / Mahoni) mengikuti bentuk kapsul lintasan
  const broadleafSpots = [];
  for (let ring = 0; ring < 3; ring++) {
    const count = 46 + ring * 12;
    const baseOffset = 8.5 + ring * 11.0;
    for (let i = 0; i < count; i++) {
      const t = (i / count) + (rand() - 0.5) * (0.45 / count) + ring * 0.011;
      const offset = baseOffset + (rand() - 0.5) * 3.8;
      const [x, z] = pointOnStadiumRing(t, offset);
      if (!isClearOfStadium(x, z, 7.2)) continue;
      broadleafSpots.push({
        x,
        z,
        s: 0.82 + rand() * 0.55,
        rotY: rand() * Math.PI * 2,
        tiltX: (rand() - 0.5) * 0.08,
        tiltZ: (rand() - 0.5) * 0.08
      });
    }
  }

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.36, 4.2, 7));
  trunkGeo.translate(0, 2.1, 0);
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({
    map: barkTex,
    color: 0x8b735b,
    roughness: 0.92,
    metalness: 0
  }));

  const crownMat = trackMat(new THREE.MeshStandardMaterial({
    map: foliageTex,
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0
  }));

  const crownGeoA = jitterIcosahedron(2.9, 41);
  const crownGeoB = jitterIcosahedron(2.3, 42);
  const crownGeoC = jitterIcosahedron(2.1, 43);

  const blCount = broadleafSpots.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, blCount);
  const crownInstA = new THREE.InstancedMesh(crownGeoA, crownMat, blCount);
  const crownInstB = new THREE.InstancedMesh(crownGeoB, crownMat, blCount);
  const crownInstC = new THREE.InstancedMesh(crownGeoC, crownMat, blCount);
  for (const im of [trunkInst, crownInstA, crownInstB, crownInstC]) {
    im.castShadow = true;
    im.receiveShadow = true;
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const greenPalette = [0x2e5a27, 0x35642b, 0x3d6e2e, 0x457532, 0x4d7a36, 0x294f22];

  broadleafSpots.forEach((p, idx) => {
    dummy.position.set(p.x, -0.02, p.z);
    dummy.rotation.set(p.tiltX, p.rotY, p.tiltZ);
    dummy.scale.set(p.s, p.s * (0.9 + rand() * 0.25), p.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    const pickColor = () => color.setHex(greenPalette[Math.floor(rand() * greenPalette.length)]);

    // Tajuk utama tengah
    dummy.position.set(p.x, 4.7 * p.s, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.s * 1.12, p.s * 0.88, p.s * 1.12);
    dummy.updateMatrix();
    crownInstA.setMatrixAt(idx, dummy.matrix);
    crownInstA.setColorAt(idx, pickColor());

    // Tajuk samping kiri
    dummy.position.set(p.x + Math.cos(p.rotY) * 1.6 * p.s, 4.2 * p.s, p.z + Math.sin(p.rotY) * 1.6 * p.s);
    dummy.scale.setScalar(p.s * 0.95);
    dummy.updateMatrix();
    crownInstB.setMatrixAt(idx, dummy.matrix);
    crownInstB.setColorAt(idx, pickColor());

    // Tajuk samping kanan
    dummy.position.set(p.x - Math.cos(p.rotY + 0.7) * 1.5 * p.s, 4.35 * p.s, p.z - Math.sin(p.rotY + 0.7) * 1.5 * p.s);
    dummy.scale.setScalar(p.s * 0.9);
    dummy.updateMatrix();
    crownInstC.setMatrixAt(idx, dummy.matrix);
    crownInstC.setColorAt(idx, pickColor());
  });
  group.add(trunkInst, crownInstA, crownInstB, crownInstC);

  // 2b. Pohon Cemara / Cypress Tinggi (cluster di sisi seberang kiri & kanan, sesuai foto IMG_152953)
  const coniferSpots = [];
  for (let i = 0; i < 14; i++) {
    const x = -74 + i * 3.1 + (rand() - 0.5) * 1.2;
    const z = 110.5 + rand() * 7.5;
    if (isClearOfStadium(x, z, 6.5)) coniferSpots.push({ x, z, s: 0.95 + rand() * 0.45 });
  }
  for (let i = 0; i < 14; i++) {
    const x = 34 + i * 3.1 + (rand() - 0.5) * 1.2;
    const z = 110.5 + rand() * 7.5;
    if (isClearOfStadium(x, z, 6.5)) coniferSpots.push({ x, z, s: 0.95 + rand() * 0.45 });
  }

  const coneGeo = trackGeo(new THREE.ConeGeometry(1.45, 5.2, 8));
  coneGeo.translate(0, 2.6, 0);
  const coniferTrunk = new THREE.InstancedMesh(trunkGeo, trunkMat, coniferSpots.length);
  const coniferTier1 = new THREE.InstancedMesh(coneGeo, crownMat, coniferSpots.length);
  const coniferTier2 = new THREE.InstancedMesh(coneGeo, crownMat, coniferSpots.length);
  const coniferTier3 = new THREE.InstancedMesh(coneGeo, crownMat, coniferSpots.length);
  for (const im of [coniferTrunk, coniferTier1, coniferTier2, coniferTier3]) {
    im.castShadow = true;
    im.receiveShadow = true;
  }
  const coniferColors = [0x244a24, 0x2b5427, 0x345c2b];

  coniferSpots.forEach((p, idx) => {
    dummy.position.set(p.x, -0.02, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(p.s * 0.55, p.s * 0.85, p.s * 0.55);
    dummy.updateMatrix();
    coniferTrunk.setMatrixAt(idx, dummy.matrix);

    const col = color.setHex(coniferColors[idx % coniferColors.length]);
    const tiers = [
      [coniferTier1, 2.2 * p.s, 1.15 * p.s, 1.0 * p.s],
      [coniferTier2, 4.6 * p.s, 0.92 * p.s, 0.92 * p.s],
      [coniferTier3, 6.8 * p.s, 0.68 * p.s, 0.85 * p.s]
    ];
    for (const [inst, y, sxz, sy] of tiers) {
      dummy.position.set(p.x, y, p.z);
      dummy.scale.set(sxz, sy, sxz);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      inst.setColorAt(idx, col);
    }
  });
  group.add(coniferTrunk, coniferTier1, coniferTier2, coniferTier3);

  // 2c. Pohon di samping kanan tribun dengan tajuk hijau
  const flamboyantGroup = new THREE.Group();
  flamboyantGroup.name = 'PohonFlamboyan';
  const flameLeafMat = trackMat(new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x3a6a2a, roughness: 0.88 }));
  const flameBloomMat = trackMat(new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x35642b, roughness: 0.88 }));
  const flameOrangeMat = trackMat(new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x457532, roughness: 0.88 }));

  for (const [fx, fz, fs] of [[-26.5, 1.8, 1.15], [-31.0, -5.5, 1.0]]) {
    const tree = new THREE.Group();
    tree.position.set(fx, 0, fz);
    const tMesh = new THREE.Mesh(trunkGeo, trunkMat);
    tMesh.scale.set(fs * 1.1, fs * 1.15, fs * 1.1);
    tMesh.castShadow = tMesh.receiveShadow = true;
    tree.add(tMesh);

    const clusters = [
      [0, 5.4, 0, 2.9, flameLeafMat],
      [2.1, 4.9, 1.1, 2.2, flameBloomMat],
      [-2.0, 5.1, -0.8, 2.3, flameOrangeMat],
      [0.6, 5.7, -1.8, 2.1, flameBloomMat],
      [-0.8, 4.7, 1.9, 2.0, flameLeafMat]
    ];
    for (const [cx, cy, cz, r, mat] of clusters) {
      const m = new THREE.Mesh(crownGeoB, mat);
      m.position.set(cx * fs, cy * fs, cz * fs);
      m.scale.set(r * fs * 0.45, r * fs * 0.34, r * fs * 0.45);
      m.castShadow = m.receiveShadow = true;
      tree.add(m);
    }
    flamboyantGroup.add(tree);
  }
  group.add(flamboyantGroup);

  // 2d. Semak / Perdu di tepi luar lintasan kapsul
  const shrubSpots = [];
  const shrubCount = 110;
  for (let i = 0; i < shrubCount; i++) {
    const t = i / shrubCount + (rand() - 0.5) * 0.004;
    const [x, z] = pointOnStadiumRing(t, 3.2 + rand() * 1.4);
    if (!isClearOfStadium(x, z, 2.8)) continue;
    shrubSpots.push({ x, z, s: 0.6 + rand() * 0.5 });
  }
  const shrubGeo = jitterIcosahedron(1.25, 99);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, crownMat, shrubSpots.length);
  shrubInst.castShadow = shrubInst.receiveShadow = true;
  shrubSpots.forEach((p, idx) => {
    dummy.position.set(p.x, 0.55 * p.s, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(p.s * 1.35, p.s * 0.85, p.s * 1.15);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(idx, dummy.matrix);
    shrubInst.setColorAt(idx, color.setHex(greenPalette[idx % greenPalette.length]));
  });
  group.add(shrubInst);
}

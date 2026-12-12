/**
 * Lingkungan sekitar Stadion ITS berdasarkan foto dokumentasi asli:
 * - Hamparan tanah dasar luar stadion
 * - Hutan/pepohonan sekeliling lintasan (InstancedMesh: Trembesi, Cemara, Flamboyan, semak)
 * - Landmark Tower ITS & gedung kampus abu-abu di sisi seberang
 * - Podium / papan skor di sisi seberang lapangan
 * - Detail lapangan & tribun: jalur paving blok, 4 bendera sudut (GLSL wind shader),
 *   2 gawang latihan portabel, tempat sampah tribun, dan bola sepak
 */
export function createEnvironment({ THREE, scene }) {
  const group = new THREE.Group();
  group.name = 'LingkunganStadionITS';

  const disposables = { geos: [], mats: [], texs: [] };
  const trackGeo = (g) => (disposables.geos.push(g), g);
  const trackMat = (m) => (disposables.mats.push(m), m);
  const trackTex = (t) => (disposables.texs.push(t), t);

  // PRNG deterministik (Mulberry32) agar tata letak pohon & semak selalu konsisten
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20261212);

  // Helper tekstur kanvas
  function makeCanvasTex(w, h, draw, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.anisotropy = 8;
    return trackTex(tex);
  }

  // Tekstur kulit kayu, dedaunan, paving, jaring, dan bola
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

  const pavingTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b9094';
    g.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 8;
    const cw = w / cols;
    const ch = h / rows;
    const r = mulberry32(303);
    for (let row = 0; row < rows; row++) {
      const offset = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const shade = 132 + Math.floor(r() * 28);
        g.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
        g.fillRect(col * cw + offset + 2, row * ch + 2, cw - 4, ch - 4);
      }
    }
  }, { repeatX: 3, repeatY: 10 });

  const netTex = makeCanvasTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(245, 248, 250, 0.85)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(w, h);
    g.moveTo(w, 0); g.lineTo(0, h);
    g.moveTo(w * 0.5, 0); g.lineTo(w, h * 0.5);
    g.moveTo(0, h * 0.5); g.lineTo(w * 0.5, h);
    g.stroke();
  }, { repeatX: 10, repeatY: 5 });

  const ballTex = makeCanvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f6f7f8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#181b1e';
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      const x = (i % 6) * (w / 6) + (i < 6 ? 0 : w / 12);
      const y = i < 6 ? h * 0.3 : h * 0.72;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const px = x + Math.cos(a) * 14;
        const py = y + Math.sin(a) * 14;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
    }
  });

  // --- 1. Extended Ground Skirt (alas rumput kampus di luar tanah.glb) ---
  const groundSkirt = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(320, 64)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x536836, roughness: 0.96, metalness: 0 }))
  );
  groundSkirt.rotation.x = -Math.PI / 2;
  groundSkirt.position.y = -0.06;
  groundSkirt.receiveShadow = true;
  groundSkirt.name = 'AlasKawasanKampus';
  group.add(groundSkirt);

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
    if (x > -26.0 && x < 26.0 && z > -24 && z < 21.0) return false;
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

  // 2c. Pohon Flamboyan (bunga merah-oranye di samping kanan tribun, sesuai WA_155128b)
  const flamboyantGroup = new THREE.Group();
  flamboyantGroup.name = 'PohonFlamboyan';
  const flameLeafMat = trackMat(new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x3a6a2a, roughness: 0.88 }));
  const flameBloomMat = trackMat(new THREE.MeshStandardMaterial({ map: foliageTex, color: 0xd04724, roughness: 0.82 }));
  const flameOrangeMat = trackMat(new THREE.MeshStandardMaterial({ map: foliageTex, color: 0xe0642c, roughness: 0.82 }));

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

  // --- 3. Landmark Sisi Seberang: Tower ITS & Gedung Abu-Abu ---
  const landmarks = new THREE.Group();
  landmarks.name = 'LandmarkKampusITS';

  // 3a. Tower ITS (X=26, Z=168, menghadap -Z ke arah stadion)
  const tower = new THREE.Group();
  tower.name = 'TowerITS';
  tower.position.set(26, 0, 168);

  const precastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe4e7ea, roughness: 0.78, metalness: 0.05 }));
  const finMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd2d8, roughness: 0.72, metalness: 0.08 }));
  const towerGlassMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x4c6b82,
    roughness: 0.14,
    metalness: 0.35,
    emissive: 0xffe4a8,
    emissiveIntensity: 0
  }));
  const friezeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x353f49, roughness: 0.65, metalness: 0.2 }));

  const mainShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19, 44, 14)), precastMat);
  mainShaft.position.y = 22;
  mainShaft.castShadow = mainShaft.receiveShadow = true;
  tower.add(mainShaft);

  // Strip kaca vertikal di tengah fasad (-Z & +Z)
  const glassStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 41.5, 14.25)), towerGlassMat);
  glassStrip.position.y = 21.2;
  tower.add(glassStrip);

  // Sirip lantai horizontal (10 tingkat) di sisi kiri/kanan fasad
  for (let floor = 1; floor <= 10; floor++) {
    const y = 3.8 + floor * 3.7;
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.4, 0.42, 14.6)), finMat);
    band.position.y = y;
    tower.add(band);

    // Pita jendela gelap per lantai di kiri & kanan strip tengah
    for (const sx of [-5.8, 5.8]) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 1.35, 14.15)), towerGlassMat);
      win.position.set(sx, y - 1.5, 0);
      tower.add(win);
    }
  }

  // Mahkota gelap & papan tulisan "TOWER ITS"
  const topFrieze = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.6, 3.2, 14.6)), friezeMat);
  topFrieze.position.y = 43.2;
  tower.add(topFrieze);

  const roofSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(23, 1.1, 17)), friezeMat);
  roofSlab.position.y = 45.35;
  roofSlab.castShadow = true;
  tower.add(roofSlab);

  const towerSignTex = makeCanvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#353f49';
    g.fillRect(0, 0, w, h);
    // Logo gerigi sederhana
    g.strokeStyle = '#6ec1e4';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(92, 48, 22, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#f2c94c';
    g.beginPath();
    g.arc(92, 48, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f4f7fa';
    g.font = 'bold 46px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText('TOWER ITS', 136, 50);
  });
  const towerSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(14.5, 2.6)),
    trackMat(new THREE.MeshStandardMaterial({ map: towerSignTex, roughness: 0.5 }))
  );
  towerSign.position.set(0, 43.2, -7.35);
  towerSign.rotation.y = Math.PI; // menghadap -Z (ke arah stadion)
  tower.add(towerSign);
  landmarks.add(tower);

  // 3b. Gedung Kampus Abu-Abu di sebelah kanan Tower ITS (IMG_152953)
  const adjBuilding = new THREE.Group();
  adjBuilding.position.set(3.5, 0, 184);
  const adjWinTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9aa1a8';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 6; c++) {
        g.fillStyle = '#4e5b68';
        g.fillRect(14 + c * 40, 12 + r * 30, 24, 16);
      }
    }
  });
  const adjBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.5, 28, 11)),
    trackMat(new THREE.MeshStandardMaterial({ map: adjWinTex, roughness: 0.78 }))
  );
  adjBody.position.y = 14;
  adjBody.castShadow = adjBody.receiveShadow = true;
  const adjTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 2.6, 5)), friezeMat);
  adjTop.position.set(1.5, 29.3, 0);
  adjBuilding.add(adjBody, adjTop);
  landmarks.add(adjBuilding);
  group.add(landmarks);

  // --- 4. Podium / Papan Skor Sisi Seberang Lapangan ---
  const scoreboard = new THREE.Group();
  scoreboard.name = 'PodiumPapanSkor';
  scoreboard.position.set(-1.8, 0, 105.6);

  const whitePlaster = trackMat(new THREE.MeshStandardMaterial({ color: 0xe5e3dc, roughness: 0.85 }));
  const rustSteel = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f432b, roughness: 0.68, metalness: 0.25 }));

  const podBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 2.2, 2.2)), whitePlaster);
  podBase.position.y = 1.1;
  podBase.castShadow = podBase.receiveShadow = true;
  scoreboard.add(podBase);

  // Tangga kecil kiri-kanan podium
  for (const sx of [-4.1, 4.1]) {
    for (let step = 0; step < 3; step++) {
      const sMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.55 * (step + 1), 1.4)), whitePlaster);
      sMesh.position.set(sx + (sx > 0 ? step * -0.15 : step * 0.15), 0.275 * (step + 1), 0);
      sMesh.castShadow = sMesh.receiveShadow = true;
      scoreboard.add(sMesh);
    }
  }

  // Rangka papan skor cokelat karat di atas podium
  for (const px of [-3.1, 0, 3.1]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.5, 0.16)), rustSteel);
    post.position.set(px, 3.45, -0.55);
    post.castShadow = true;
    scoreboard.add(post);
  }
  for (const py of [2.55, 3.45, 4.55]) {
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.14, 0.14)), rustSteel);
    bar.position.set(0, py, -0.55);
    bar.castShadow = true;
    scoreboard.add(bar);
  }
  const flagUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0xf2c94c) },
    uColorB: { value: new THREE.Color(0xd94e34) }
  };

  const idFlagMat = trackMat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: flagUniforms.uTime,
      uColorTop: { value: new THREE.Color(0xce1126) },
      uColorBottom: { value: new THREE.Color(0xf7f7f7) }
    },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float pin = smoothstep(0.0, 0.12, uv.x);
        float wave = sin(uv.x * 7.5 - uTime * 4.4 + uv.y * 1.6) * 0.14 * pin;
        float flutter = cos(uv.x * 14.0 - uTime * 7.2) * 0.04 * pin;
        pos.z += wave + flutter;
        pos.y += sin(uv.x * 5.0 - uTime * 3.2) * 0.035 * pin;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorTop;
      uniform vec3 uColorBottom;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uColorBottom, uColorTop, step(0.5, vUv.y));
        float fold = 0.90 + 0.10 * sin(vUv.x * 7.5);
        gl_FragColor = vec4(col * fold, 1.0);
      }
    `
  }));
  const idFlagGeo = trackGeo(new THREE.PlaneGeometry(1.8, 1.2, 18, 6));
  idFlagGeo.translate(0.9, 0, 0); // tepi kiri menempel tiang

  const flagMast = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 9.5, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d5da, roughness: 0.4, metalness: 0.6 }))
  );
  flagMast.position.set(0, 4.75, 0.45);
  flagMast.castShadow = true;
  scoreboard.add(flagMast);

  const finialMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.3, metalness: 0.75 }));
  const mastFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 12, 10)), finialMat);
  mastFinial.position.set(0, 9.54, 0.45);
  scoreboard.add(mastFinial);

  const podiumFlag = new THREE.Mesh(idFlagGeo, idFlagMat);
  podiumFlag.name = 'BenderaIndonesiaPodium';
  podiumFlag.position.set(0.04, 8.82, 0.45);
  podiumFlag.rotation.y = 0.25;
  scoreboard.add(podiumFlag);
  group.add(scoreboard);

  // Bendera Indonesia di puncak tiang bendera menara tribun belakang
  const tribuneFlag = new THREE.Mesh(idFlagGeo, idFlagMat);
  tribuneFlag.name = 'BenderaIndonesiaTribun';
  tribuneFlag.position.set(0.03, 10.95, -8.23);
  tribuneFlag.scale.setScalar(0.85);
  tribuneFlag.rotation.y = 0.25;
  group.add(tribuneFlag);

  // --- 5. Detail Lapangan & Tribun ---
  // 5a. Jalur Paving Blok dari Tangga Tribun ke Lintasan (IMG_152953)
  const pavingPath = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.2, 0.04, 10.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.88, metalness: 0 }))
  );
  pavingPath.position.set(0, 0.015, 12.6);
  pavingPath.receiveShadow = true;
  pavingPath.name = 'JalurPavingTribun';
  group.add(pavingPath);

  // 5b. 4 Bendera Sudut Lapangan dengan Custom GLSL Wind Shader
  const flagMat = trackMat(new THREE.ShaderMaterial({
    uniforms: flagUniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float pin = smoothstep(0.0, 0.15, uv.x);
        float wave = sin(uv.x * 11.0 - uTime * 5.2 + uv.y * 2.0) * 0.055 * pin;
        float flutter = cos(uv.x * 20.0 - uTime * 8.0) * 0.018 * pin;
        pos.z += wave + flutter;
        pos.y += sin(uv.x * 7.0 - uTime * 3.8) * 0.02 * pin;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uColorB, uColorA, step(0.5, vUv.y));
        float shade = 0.88 + 0.12 * sin(vUv.x * 11.0);
        gl_FragColor = vec4(col * shade, 1.0);
      }
    `
  }));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.025, 1.55, 8));
  poleGeo.translate(0, 0.775, 0);
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.45 }));
  const flagGeo = trackGeo(new THREE.PlaneGeometry(0.44, 0.30, 12, 4));
  flagGeo.translate(0.22, 0, 0); // tepi kiri menempel tiang

  const corners = [[-52.8, 27.2], [49.2, 27.2], [-52.8, 97.2], [49.2, 97.2]];
  corners.forEach(([cx, cz], idx) => {
    const cf = new THREE.Group();
    cf.name = `BenderaSudut_${idx + 1}`;
    cf.position.set(cx, 0, cz);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.castShadow = true;
    const cloth = new THREE.Mesh(flagGeo, flagMat);
    cloth.position.set(0, 1.36, 0);
    cloth.rotation.y = 0.35;
    cf.add(pole, cloth);
    group.add(cf);
  });

  // 5c. 2 Gawang Latihan Kecil Portabel (IMG_152953 & IMG_153001)
  const miniGoalFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.42, metalness: 0.3 }));
  const miniGoalNetMat = trackMat(new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
    roughness: 0.85
  }));

  function createMiniGoal(x, z, rotY) {
    const mg = new THREE.Group();
    mg.position.set(x, 0, z);
    mg.rotation.y = rotY;
    const W = 3.6;
    const H = 1.65;
    const D = 0.95;
    const r = 0.032;

    const addBar = (w, h, d, bx, by, bz) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), miniGoalFrameMat);
      m.position.set(bx, by, bz);
      m.castShadow = true;
      mg.add(m);
    };
    addBar(r * 2, H, r * 2, -W / 2, H / 2, 0);
    addBar(r * 2, H, r * 2, W / 2, H / 2, 0);
    addBar(W + r * 2, r * 2, r * 2, 0, H, 0);
    addBar(r * 2, H, r * 2, -W / 2, H / 2, -D);
    addBar(r * 2, H, r * 2, W / 2, H / 2, -D);
    addBar(W, r * 2, r * 2, 0, H, -D);
    addBar(W, r * 2, r * 2, 0, r, -D);
    addBar(r * 2, r * 2, D, -W / 2, H, -D / 2);
    addBar(r * 2, r * 2, D, W / 2, H, -D / 2);
    addBar(r * 2, r * 2, D, -W / 2, r, -D / 2);
    addBar(r * 2, r * 2, D, W / 2, r, -D / 2);

    const backNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, H)), miniGoalNetMat);
    backNet.position.set(0, H / 2, -D);
    const topNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), miniGoalNetMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(0, H, -D / 2);
    const leftNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(D, H)), miniGoalNetMat);
    leftNet.rotation.y = Math.PI / 2;
    leftNet.position.set(-W / 2, H / 2, -D / 2);
    const rightNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(D, H)), miniGoalNetMat);
    rightNet.rotation.y = Math.PI / 2;
    rightNet.position.set(W / 2, H / 2, -D / 2);
    mg.add(backNet, topNet, leftNet, rightNet);
    return mg;
  }
  group.add(createMiniGoal(14.5, 19.0, 0));
  group.add(createMiniGoal(-56.5, 36.0, Math.PI / 2));

  // 5d. Tempat Sampah Tribun (kuning & merah, sesuai IMG_153001 & Laporan Week 11)
  const binGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.20, 0.78, 12));
  binGeo.translate(0, 0.39, 0);
  const lidGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12));
  const yellowBin = new THREE.Mesh(binGeo, trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a82a, roughness: 0.45 })));
  yellowBin.position.set(-18.6, 0, 6.2);
  yellowBin.castShadow = yellowBin.receiveShadow = true;
  const yellowLid = new THREE.Mesh(lidGeo, trackMat(new THREE.MeshStandardMaterial({ color: 0x303438, roughness: 0.5 })));
  yellowLid.position.y = 0.8;
  yellowBin.add(yellowLid);

  const redBin = new THREE.Mesh(binGeo, trackMat(new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.45 })));
  redBin.position.set(4.4, 0, 8.5);
  redBin.castShadow = redBin.receiveShadow = true;
  const redLid = new THREE.Mesh(lidGeo, yellowLid.material);
  redLid.position.y = 0.8;
  redBin.add(redLid);
  group.add(yellowBin, redBin);

  // 5e. Bola Sepak di Titik Tengah Lapangan
  const soccerBall = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.115, 20, 16)),
    trackMat(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.48, metalness: 0.05 }))
  );
  soccerBall.name = 'BolaSepak';
  soccerBall.position.set(-1.85, 0.115, 62.2);
  soccerBall.castShadow = soccerBall.receiveShadow = true;
  group.add(soccerBall);

  scene.add(group);

  function update(dt, timeHours = 15.5) {
    if (dt > 0) {
      flagUniforms.uTime.value += dt;
    }
    // Nyalakan pendaran jendela Tower ITS secara halus saat senja/malam
    const nightGlow = timeHours >= 17.5 || timeHours < 5.5 ? 0.55 : 0;
    towerGlassMat.emissiveIntensity = nightGlow;
  }

  function dispose() {
    scene.remove(group);
    for (const g of disposables.geos) g.dispose();
    for (const m of disposables.mats) m.dispose();
    for (const t of disposables.texs) t.dispose();
  }

  return { group, update, dispose };
}

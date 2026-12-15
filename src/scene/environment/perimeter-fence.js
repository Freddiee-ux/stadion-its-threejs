export function addPerimeterFence({ THREE, group, trackGeo, trackMat, makeCanvasTex }) {
  const fenceGroup = new THREE.Group();
  fenceGroup.name = 'PagarJaringStadion';

  // Build ordered perimeter vertices from right outer wall (+28.8, -8.4) around the stadium to (-28.8, -8.4)
  const pts = [];
  const pushStraight = (x1, z1, x2, z2, targetStep = 2.7) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(1, Math.round(len / targetStep));
    const startIdx = pts.length === 0 ? 0 : 1;
    for (let i = startIdx; i <= steps; i++) {
      const t = i / steps;
      pts.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]);
    }
  };
  const pushArc = (cx, cz, radius, aStart, aEnd, steps = 54) => {
    for (let i = 1; i <= steps; i++) {
      const a = aStart + (aEnd - aStart) * (i / steps);
      pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius]);
    }
  };

  // 1. Right north wing
  pushStraight(28.8, -8.4, 37.2, -8.4);
  pushStraight(37.2, -8.4, 37.2, 12.5);
  // 2. East semicircular arc
  pushArc(37.2, 60.5, 48.0, -Math.PI * 0.5, Math.PI * 0.5, 54);
  // 3. South straight (behind scoreboard podium)
  pushStraight(37.2, 108.5, -40.8, 108.5);
  // 4. West semicircular arc
  pushArc(-40.8, 60.5, 48.0, Math.PI * 0.5, Math.PI * 1.5, 54);
  // 5. Left north wing
  pushStraight(-40.8, 12.5, -40.8, -8.4);
  pushStraight(-40.8, -8.4, -28.8, -8.4);

  // Welded-wire mesh texture (galvanized silver wires on transparent background)
  const wireTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cols = 16;
    const rows = 10;
    const cw = w / cols;
    const ch = h / rows;

    // Horizontal wires
    g.fillStyle = '#c8cfd4';
    for (let r = 0; r <= rows; r++) {
      const y = Math.min(h - 3, Math.round(r * ch));
      const thick = (r === 3 || r === 7) ? 4 : 2.5;
      g.fillRect(0, y, w, thick);
    }
    // Vertical wires with subtle highlight edge
    for (let c = 0; c < cols; c++) {
      const x = Math.round(c * cw);
      g.fillStyle = '#adb6bc';
      g.fillRect(x, 0, 3, h);
      g.fillStyle = '#e2e8ec';
      g.fillRect(x, 0, 1.5, h);
    }
  }, { repeatX: 3, repeatY: 2 });

  // Unit-width folded V-bend panel geometry (x in [-0.5, 0.5])
  const profile = [
    [0.04, 0],
    [0.55, 0],
    [0.65, 0.075],
    [0.75, 0],
    [1.55, 0],
    [1.65, 0.075],
    [1.75, 0],
    [2.20, 0]
  ];
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < profile.length; i++) {
    const [y, z] = profile[i];
    const v = (y - 0.04) / (2.20 - 0.04);
    positions.push(-0.5, y, z, 0.5, y, z);
    uvs.push(0, v, 1, v);
    if (i < profile.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const panelGeo = new THREE.BufferGeometry();
  panelGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  panelGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  panelGeo.setIndex(indices);
  panelGeo.computeVertexNormals();
  trackGeo(panelGeo);

  const panelMat = trackMat(new THREE.MeshStandardMaterial({
    map: wireTex,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.42,
    metalness: 0.55
  }));

  const postGeo = trackGeo(new THREE.BoxGeometry(0.08, 2.30, 0.08));
  postGeo.translate(0, 1.15, 0);
  const postMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x363b40,
    roughness: 0.55,
    metalness: 0.55
  }));

  const segCount = pts.length - 1;
  const postInst = new THREE.InstancedMesh(postGeo, postMat, pts.length);
  postInst.castShadow = true;
  postInst.receiveShadow = true;
  postInst.name = 'TiangPagarJaring';

  const panelInst = new THREE.InstancedMesh(panelGeo, panelMat, segCount);
  panelInst.receiveShadow = true;
  panelInst.name = 'PanelPagarJaring';

  const dummy = new THREE.Object3D();
  for (let i = 0; i < pts.length; i++) {
    const [px, pz] = pts[i];
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    if (i < segCount) {
      const [nx, nz] = pts[i + 1];
      dummy.rotation.y = Math.atan2(-(nz - pz), nx - px);
    } else if (i > 0) {
      const [pxPrev, pzPrev] = pts[i - 1];
      dummy.rotation.y = Math.atan2(-(pz - pzPrev), px - pxPrev);
    }
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  }

  const colliderGeo = trackGeo(new THREE.BoxGeometry(1, 2.30, 0.16));
  for (let i = 0; i < segCount; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;

    dummy.position.set(mx, 0, mz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(segLen, 1, 1);
    dummy.updateMatrix();
    panelInst.setMatrixAt(i, dummy.matrix);

    const colMesh = new THREE.Mesh(colliderGeo, postMat);
    colMesh.position.set(mx, 1.15, mz);
    colMesh.rotation.y = angle;
    colMesh.scale.set(segLen, 1, 1);
    colMesh.visible = false;
    colMesh.userData.walkCollider = true;
    fenceGroup.add(colMesh);
  }

  fenceGroup.add(postInst, panelInst);
  group.add(fenceGroup);
}

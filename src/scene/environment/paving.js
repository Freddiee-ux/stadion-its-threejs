export function addPaving({ THREE, group, trackGeo, trackMat, makeCanvasTex, mulberry32 }) {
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
  // 5a. Jalur Paving Blok dari Tangga Tribun ke Lintasan (IMG_152953)
  const pavingPath = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.2, 0.04, 10.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.88, metalness: 0 }))
  );
  pavingPath.position.set(0, 0.015, 12.6);
  pavingPath.receiveShadow = true;
  pavingPath.name = 'JalurPavingTribun';
  group.add(pavingPath);

  // 5b. Pelataran Paving Blok / Beton di Belakang Tribun (melanjutkan alas fondasi tribun)
  const rearPavingTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c6064';
    g.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 12;
    const cw = w / cols;
    const ch = h / rows;
    const r = mulberry32(808);
    for (let row = 0; row < rows; row++) {
      const offset = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const shade = 114 + Math.floor(r() * 24);
        g.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 2})`;
        g.fillRect(col * cw + offset + 1.5, row * ch + 1.5, cw - 3, ch - 3);
      }
    }
  }, { repeatX: 38, repeatY: 14 });

  const rearPlaza = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(64, 0.06, 24.0)),
    trackMat(new THREE.MeshStandardMaterial({ map: rearPavingTex, roughness: 0.90, metalness: 0.02 }))
  );
  rearPlaza.position.set(0, -0.02, -19.0);
  rearPlaza.receiveShadow = true;
  rearPlaza.name = 'PelataranPavingBelakang';
  group.add(rearPlaza);

  const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c9fa1, roughness: 0.88, metalness: 0 }));
  const curbGroup = new THREE.Group();
  curbGroup.name = 'KanstinPelataranBelakang';
  const backCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64.36, 0.10, 0.18)), curbMat);
  backCurb.position.set(0, 0.04, -31.0);
  backCurb.castShadow = backCurb.receiveShadow = true;
  curbGroup.add(backCurb);

  const sideCurbGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.10, 24.0));
  for (const sx of [-32.0, 32.0]) {
    const sideCurb = new THREE.Mesh(sideCurbGeo, curbMat);
    sideCurb.position.set(sx, 0.04, -19.0);
    sideCurb.castShadow = sideCurb.receiveShadow = true;
    curbGroup.add(sideCurb);
  }
  group.add(curbGroup);
}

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
}

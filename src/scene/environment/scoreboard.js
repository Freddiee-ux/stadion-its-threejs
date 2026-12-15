export function addScoreboard({ THREE, group, trackGeo, trackMat }) {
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
  group.add(scoreboard);
}

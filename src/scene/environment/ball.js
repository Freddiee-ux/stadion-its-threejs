export function addBall({ THREE, group, trackGeo, trackMat, makeCanvasTex }) {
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
  // 5e. Bola Sepak di Titik Tengah Lapangan
  const soccerBall = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.115, 20, 16)),
    trackMat(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.48, metalness: 0.05 }))
  );
  soccerBall.name = 'BolaSepak';
  soccerBall.position.set(-1.85, 0.115, 62.2);
  soccerBall.castShadow = soccerBall.receiveShadow = true;
  group.add(soccerBall);
}

export function addTrainingGoals({ THREE, group, trackGeo, trackMat, makeCanvasTex }) {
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
}

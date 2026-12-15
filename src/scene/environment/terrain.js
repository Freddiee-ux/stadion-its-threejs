export function addTerrain({ THREE, group, model, trackGeo, trackMat }) {
  // Gunakan material rumput dari tanah.glb agar warna, tekstur, dan relief sama.
  let groundMaterial;
  model?.traverse(obj => {
    if (obj.isMesh && obj.name.replace(/[^a-z0-9]/gi, '').toLowerCase() === 'tanahdasarareastadionits') {
      groundMaterial = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    }
  });
  if (!groundMaterial) throw new Error('Material tanah stadion tidak ditemukan.');

  // UV mengikuti koordinat tanah.glb, termasuk pada area di luar batas model.
  function mapGroundUV(geometry) {
    const positions = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = -positions.getY(i);
      uv.setXY(i, (x + 93) / 183, (z + 12.5) / 124.5);
    }
    uv.needsUpdate = true;
    return geometry;
  }

  // Area di luar pepohonan kembali memakai material polos semula.
  const groundSkirt = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(320, 64)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x536836, roughness: 0.96, metalness: 0 }))
  );
  groundSkirt.rotation.x = -Math.PI / 2;
  groundSkirt.position.y = -0.12;
  groundSkirt.receiveShadow = true;
  groundSkirt.name = 'AlasKawasanKampus';
  group.add(groundSkirt);

  // Hamparan rumput mengikuti bentuk kapsul lintasan dan mencakup ketiga
  // baris pohon beserta ruang untuk tajuknya.
  const grassCenterX = -1.8;
  const grassCenterY = -60.5; // koordinat lokal Shape menjadi -Z setelah rotasi
  const grassHalfStraight = 39;
  function grassCapsule(path, radius) {
    path.absarc(grassCenterX + grassHalfStraight, grassCenterY, radius, -Math.PI / 2, Math.PI / 2, false);
    path.absarc(grassCenterX - grassHalfStraight, grassCenterY, radius, Math.PI / 2, Math.PI * 1.5, false);
    path.closePath();
    return path;
  }
  const grassOutline = grassCapsule(new THREE.Shape(), 82);
  // Bagian tengah tidak perlu ditutupi karena sudah memakai tanah.glb.
  grassOutline.holes.push(grassCapsule(new THREE.Path(), 46));
  const grassCover = new THREE.Mesh(
    trackGeo(mapGroundUV(new THREE.ShapeGeometry(grassOutline, 64))),
    groundMaterial
  );
  grassCover.name = 'RumputAreaPepohonan';
  grassCover.rotation.x = -Math.PI / 2;
  grassCover.position.y = -0.06;
  grassCover.receiveShadow = true;
  group.add(grassCover);
}

export function addBins({ THREE, group, trackGeo, trackMat }) {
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
}

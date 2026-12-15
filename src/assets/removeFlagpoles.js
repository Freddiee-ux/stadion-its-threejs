// Tiang bendera menara menyatu dengan bracing dalam satu mesh Blender.
// Hapus hanya segitiga tiang berdasarkan posisi lokalnya pada mesh tersebut.
export function removeFlagpoles(root) {
  root.traverse(obj => {
    if (!obj.isMesh || !obj.name.replace(/[^a-z0-9]/gi, '').toLowerCase()
      .includes('bracingsilangdantiangbenderamenara')) return;

    const geometry = obj.geometry;
    const positions = geometry.getAttribute('position');
    const indices = geometry.getIndex();
    if (!positions || !indices) return;

    const kept = [];
    for (let i = 0; i < indices.count; i += 3) {
      const triangle = [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)];
      const isFlagpole = triangle.every(index => positions.getZ(index) < -0.05);
      if (!isFlagpole) kept.push(...triangle);
    }
    const withoutPole = geometry.clone();
    withoutPole.setIndex(kept);
    obj.geometry = withoutPole;
  });
}

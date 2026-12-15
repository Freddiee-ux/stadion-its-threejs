// Bendera podium dan empat bendera sudut lapangan. Menara belakang tribun tetap tanpa bendera.
export function addFlags({ THREE, group, trackGeo, trackMat }) {
  const podium = new THREE.Group();
  podium.name = "BenderaPodium";
  podium.position.set(-1.8, 0, 105.6);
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
  podium.add(flagMast);

  const finialMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.3, metalness: 0.75 }));
  const mastFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 12, 10)), finialMat);
  mastFinial.position.set(0, 9.54, 0.45);
  podium.add(mastFinial);

  const podiumFlag = new THREE.Mesh(idFlagGeo, idFlagMat);
  podiumFlag.name = 'BenderaIndonesiaPodium';
  podiumFlag.position.set(0.04, 8.82, 0.45);
  podiumFlag.rotation.y = 0.25;
  podium.add(podiumFlag);
  group.add(podium);

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.027, 0.032, 1.75, 10));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.45 }));
  const fabricMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xf3c522,
    side: THREE.DoubleSide
  }));
  // Bendera segitiga kuning dibuat sebagai geometri baru yang mudah terlihat dari kedua sisi.
  const fabricGeo = trackGeo(new THREE.BufferGeometry());
  fabricGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0.40, 0, 0.73, 0.17, 0, 0, 0.04, 0
  ], 3));
  fabricGeo.computeVertexNormals();

  const corners = [[-52.8, 27.2], [49.2, 27.2], [-52.8, 97.2], [49.2, 97.2]];
  corners.forEach(([cx, cz], idx) => {
    const cf = new THREE.Group();
    cf.name = `BenderaSudut_${idx + 1}`;
    cf.position.set(cx, 0.045, cz);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 0.875;
    pole.castShadow = true;
    const cloth = new THREE.Mesh(fabricGeo, fabricMat);
    cloth.position.y = 1.35;
    cloth.rotation.y = 0.35 + idx * 0.4;
    cf.add(pole, cloth);
    group.add(cf);
  });

  return (dt) => { if (dt > 0) flagUniforms.uTime.value += dt; };
}

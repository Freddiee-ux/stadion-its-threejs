import * as THREE from 'three';

/**
 * Builder aset prosedural Three.js mandiri untuk katalog & 3D Asset Viewer.
 * Setiap fungsi mengembalikan THREE.Group / THREE.Mesh terpusat di (0, 0, 0) dengan alas y = 0.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTex(w, h, draw, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 8;
  return tex;
}

function makeBarkTex() {
  return makeCanvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#5a4332';
    g.fillRect(0, 0, w, h);
    const r = mulberry32(101);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(42,29,20,0.42)' : 'rgba(110,85,63,0.3)';
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 18 + r() * 45);
    }
  });
}

function makeFoliageTex() {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    const r = mulberry32(202);
    for (let i = 0; i < 650; i++) {
      const v = 175 + Math.floor(r() * 80);
      g.fillStyle = `rgba(${v - 18}, ${v}, ${v - 28}, 0.38)`;
      g.beginPath();
      g.arc(r() * w, r() * h, 4 + r() * 10, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function jitterIcosahedron(radius, seed) {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  const r = mulberry32(seed);
  const cache = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let scale = cache.get(key);
    if (scale === undefined) {
      scale = 0.84 + r() * 0.32;
      cache.set(key, scale);
    }
    pos.setXYZ(i, x * scale, y * scale * 0.82, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createScoreboardPodium() {
  const scoreboard = new THREE.Group();
  scoreboard.name = 'PodiumPapanSkor';

  const whitePlaster = new THREE.MeshStandardMaterial({ color: 0xe5e3dc, roughness: 0.85 });
  const rustSteel = new THREE.MeshStandardMaterial({ color: 0x6f432b, roughness: 0.68, metalness: 0.25 });

  const podBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 2.2), whitePlaster);
  podBase.position.y = 1.1;
  podBase.castShadow = podBase.receiveShadow = true;
  scoreboard.add(podBase);

  for (const sx of [-4.1, 4.1]) {
    for (let step = 0; step < 3; step++) {
      const sMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55 * (step + 1), 1.4), whitePlaster);
      sMesh.position.set(sx + (sx > 0 ? step * -0.15 : step * 0.15), 0.275 * (step + 1), 0);
      sMesh.castShadow = sMesh.receiveShadow = true;
      scoreboard.add(sMesh);
    }
  }

  for (const px of [-3.1, 0, 3.1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), rustSteel);
    post.position.set(px, 3.45, -0.55);
    post.castShadow = true;
    scoreboard.add(post);
  }
  for (const py of [2.55, 3.45, 4.55]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.14), rustSteel);
    bar.position.set(0, py, -0.55);
    bar.castShadow = true;
    scoreboard.add(bar);
  }

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, 9.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xd0d5da, roughness: 0.4, metalness: 0.6 })
  );
  mast.position.set(0, 4.75, 0.45);
  mast.castShadow = true;
  scoreboard.add(mast);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.3, metalness: 0.75 })
  );
  finial.position.set(0, 9.54, 0.45);
  scoreboard.add(finial);

  const uTime = { value: 0.6 };
  const flagMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime,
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
  });
  const flagGeo = new THREE.PlaneGeometry(1.8, 1.2, 18, 6);
  flagGeo.translate(0.9, 0, 0);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0.04, 8.82, 0.45);
  flag.rotation.y = 0.25;
  scoreboard.add(flag);

  scoreboard.userData.onUpdate = (dt) => { uTime.value += dt; };
  return scoreboard;
}

export function createForestSample() {
  const forest = new THREE.Group();
  forest.name = 'SampelPepohonanStadion';

  const barkTex = makeBarkTex();
  const foliageTex = makeFoliageTex();
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x8b735b, roughness: 0.92 });
  const leafA = new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x35642b, roughness: 0.88 });
  const leafB = new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x457532, roughness: 0.88 });
  const coniferMat = new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x2b5427, roughness: 0.88 });

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 4.2, 8);
  trunkGeo.translate(0, 2.1, 0);

  // 1. Pohon Trembesi di kiri
  const trembesi = new THREE.Group();
  trembesi.position.set(-2.6, 0, 0.4);
  const t1 = new THREE.Mesh(trunkGeo, trunkMat);
  t1.castShadow = t1.receiveShadow = true;
  trembesi.add(t1);
  for (const [cx, cy, cz, r, mat] of [
    [0, 4.8, 0, 2.7, leafA],
    [1.6, 4.3, 0.6, 2.1, leafB],
    [-1.4, 4.4, -0.5, 2.0, leafA]
  ]) {
    const c = new THREE.Mesh(jitterIcosahedron(r, 41 + Math.round(r * 10)), mat);
    c.position.set(cx, cy, cz);
    c.castShadow = c.receiveShadow = true;
    trembesi.add(c);
  }
  forest.add(trembesi);

  // 2. Pohon Cemara tinggi di kanan
  const cemara = new THREE.Group();
  cemara.position.set(3.0, 0, -0.5);
  const t2 = new THREE.Mesh(trunkGeo, trunkMat);
  t2.scale.set(0.6, 0.85, 0.6);
  t2.castShadow = t2.receiveShadow = true;
  cemara.add(t2);
  const coneGeo = new THREE.ConeGeometry(1.45, 5.2, 8);
  coneGeo.translate(0, 2.6, 0);
  for (const [y, sxz, sy] of [[2.2, 1.15, 1.0], [4.6, 0.92, 0.92], [6.8, 0.68, 0.85]]) {
    const tier = new THREE.Mesh(coneGeo, coniferMat);
    tier.position.y = y;
    tier.scale.set(sxz, sy, sxz);
    tier.castShadow = tier.receiveShadow = true;
    cemara.add(tier);
  }
  forest.add(cemara);

  // 3. Semak tepi lintasan di tengah-depan
  const shrub = new THREE.Mesh(jitterIcosahedron(1.15, 99), leafB);
  shrub.position.set(0.3, 0.6, 1.8);
  shrub.scale.set(1.3, 0.8, 1.1);
  shrub.castShadow = shrub.receiveShadow = true;
  forest.add(shrub);

  return forest;
}

export function createCumulusCloudSample() {
  const group = new THREE.Group();
  group.name = 'AwanCumulus3D';

  const puffTex = makeCanvasTex(256, 256, (g) => {
    const lobes = [
      [128, 134, 62, 0.92], [96, 138, 50, 0.85], [162, 138, 50, 0.85],
      [112, 102, 46, 0.88], [146, 104, 44, 0.86], [128, 86, 40, 0.84],
      [76, 152, 38, 0.72], [180, 152, 38, 0.72], [98, 160, 42, 0.76],
      [158, 160, 42, 0.76], [128, 158, 46, 0.80], [88, 118, 34, 0.70],
      [168, 118, 34, 0.70], [128, 118, 52, 0.65]
    ];
    for (const [cx, cy, r, alpha] of lobes) {
      const grad = g.createRadialGradient(cx, cy - r * 0.12, r * 0.12, cx, cy, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.55, `rgba(255, 255, 255, ${alpha * 0.58})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }
  });

  // 1 gugusan awan cumulus menggunakan Sprite puff berposisi nyata agar ter-frame di tengah viewer
  const puffs = [
    // Lapisan dasar datar & sedikit lebih gelap
    [-5.8, 3.6, 0.6, 9.6, 6.4, 0xb8cade, 0.88, -0.12],
    [-2.0, 3.3, -1.2, 11.4, 6.8, 0xb4c6d8, 0.90, 0.08],
    [2.4, 3.4, 1.0, 11.2, 6.8, 0xb8cade, 0.90, -0.05],
    [5.8, 3.7, -0.5, 9.2, 6.2, 0xc3d4e4, 0.86, 0.14],
    [0.0, 4.1, 2.2, 10.2, 6.6, 0xc9d8e6, 0.88, 0.04],
    // Lapisan tengah & puncak menggumpal cerah
    [-3.6, 5.5, 0.3, 9.0, 7.6, 0xe4edf6, 0.92, -0.18],
    [3.4, 5.4, -0.4, 8.8, 7.4, 0xe6eff8, 0.92, 0.16],
    [-1.4, 6.6, -1.1, 9.4, 8.2, 0xf2f7fc, 0.95, 0.10],
    [1.6, 6.7, 0.9, 9.2, 8.2, 0xf4f8fd, 0.95, -0.11],
    [0.0, 7.8, 0.0, 8.8, 8.4, 0xffffff, 0.98, 0.02],
    [-4.8, 4.9, -1.4, 7.6, 6.4, 0xd8e4f0, 0.85, 0.22],
    [4.6, 4.8, 1.3, 7.4, 6.2, 0xdce7f2, 0.85, -0.20]
  ];

  const sprites = puffs.map(([x, y, z, w, h, color, opacity, rot]) => {
    const mat = new THREE.SpriteMaterial({
      map: puffTex,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      rotation: rot
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(w, h, 1);
    sprite.userData.baseY = y;
    sprite.userData.phase = x * 0.4 + z * 0.3;
    group.add(sprite);
    return sprite;
  });

  let t = 0;
  group.userData.onUpdate = (dt) => {
    t += dt;
    for (const s of sprites) {
      s.position.y = s.userData.baseY + Math.sin(t * 1.1 + s.userData.phase) * 0.18;
    }
  };
  return group;
}

export function createCornerFlag() {
  const cf = new THREE.Group();
  cf.name = 'BenderaSudut';

  const poleGeo = new THREE.CylinderGeometry(0.027, 0.032, 1.75, 10);
  const pole = new THREE.Mesh(poleGeo, new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.45 }));
  pole.position.y = 0.875;
  pole.castShadow = true;

  const fabricMat = new THREE.MeshBasicMaterial({
    color: 0xf3c522,
    side: THREE.DoubleSide
  });
  const fabricGeo = new THREE.BufferGeometry();
  fabricGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0.40, 0, 0.73, 0.17, 0, 0, 0.04, 0
  ], 3));
  fabricGeo.computeVertexNormals();

  const cloth = new THREE.Mesh(fabricGeo, fabricMat);
  cloth.position.y = 1.35;
  cf.add(pole, cloth);
  return cf;
}

export function createMiniGoal() {
  const mg = new THREE.Group();
  mg.name = 'GawangMiniPortabel';

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.42, metalness: 0.3 });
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
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
    roughness: 0.85
  });

  const W = 3.6;
  const H = 1.65;
  const D = 0.95;
  const r = 0.032;
  const addBar = (w, h, d, bx, by, bz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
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

  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(W, H), netMat);
  backNet.position.set(0, H / 2, -D);
  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(W, D), netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(0, H, -D / 2);
  const leftNet = new THREE.Mesh(new THREE.PlaneGeometry(D, H), netMat);
  leftNet.rotation.y = Math.PI / 2;
  leftNet.position.set(-W / 2, H / 2, -D / 2);
  const rightNet = new THREE.Mesh(new THREE.PlaneGeometry(D, H), netMat);
  rightNet.rotation.y = Math.PI / 2;
  rightNet.position.set(W / 2, H / 2, -D / 2);
  mg.add(backNet, topNet, leftNet, rightNet);
  return mg;
}

export function createSoccerBall() {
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

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 24, 18),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.48, metalness: 0.05 })
  );
  ball.name = 'BolaSepak';
  ball.position.y = 0.115;
  ball.castShadow = ball.receiveShadow = true;
  return ball;
}

export function createTrashBins() {
  const group = new THREE.Group();
  group.name = 'TempatSampahTribun';

  const binGeo = new THREE.CylinderGeometry(0.24, 0.20, 0.78, 16);
  binGeo.translate(0, 0.39, 0);
  const lidGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.08, 16);
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x303438, roughness: 0.5 });

  for (const [x, color] of [[-0.45, 0xd4a82a], [0.45, 0xb8322a]]) {
    const bin = new THREE.Mesh(binGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
    bin.position.x = x;
    bin.castShadow = bin.receiveShadow = true;
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.position.y = 0.8;
    bin.add(lid);
    group.add(bin);
  }
  return group;
}

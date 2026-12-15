import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Menciptakan sistem pencahayaan terpadu untuk Stadion ITS:
 * - Procedural Sky + starfield malam
 * - Environment map PBR (PMREMGenerator + RoomEnvironment)
 * - HemisphereLight + DirectionalLight (matahari/bulan dengan shadow map)
 * - 4 SpotLight lampu sorot atap tribun + 3 PointLight lobi/bawah atap
 * - Penyesuaian material PBR (kaca, logam, keramik lobi, dugout, gawang)
 */

export function createLightingSystem({ THREE, renderer, scene, model }) {
  const state = {
    time: 15.5,
    sunMultiplier: 1.0,
    floodlights: 'auto', // 'auto' | 'on' | 'off'
    shadows: true,
    autoCycle: false
  };

  // --- 1. Environment Map untuk refleksi PBR ---
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.72;

  // --- 2. Procedural Sky, Sun, Moon, Clouds & Starfield ---
  const sky = new Sky();
  sky.scale.setScalar(900);
  const skyUniforms = sky.material.uniforms;
  skyUniforms.turbidity.value = 4.5;
  skyUniforms.rayleigh.value = 1.8;
  skyUniforms.mieCoefficient.value = 0.005;
  skyUniforms.mieDirectionalG.value = 0.82;
  scene.add(sky);

  function createGlowTexture(innerRgba, midRgba, outerRgba) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.35, midRgba);
    grad.addColorStop(1, outerRgba);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMoonTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#f2efe6';
    g.fillRect(0, 0, 256, 256);

    // Maria patches (subtle darker lunar seas)
    const maria = [
      [96, 86, 46, 36, 0.14],
      [154, 118, 38, 44, 0.12],
      [112, 158, 52, 28, 0.10],
      [168, 76, 24, 22, 0.11],
      [74, 134, 28, 32, 0.09]
    ];
    for (const [cx, cy, rx, ry, alpha] of maria) {
      const grad = g.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0, `rgba(92, 100, 115, ${alpha})`);
      grad.addColorStop(1, 'rgba(92, 100, 115, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0.3, 0, Math.PI * 2);
      g.fill();
    }

    // Soft craters
    const craters = [
      [82, 72, 12], [140, 62, 9], [182, 146, 14], [108, 132, 10],
      [62, 174, 11], [156, 184, 8], [198, 98, 7], [122, 94, 7]
    ];
    for (const [cx, cy, r] of craters) {
      const grad = g.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 1, cx, cy, r);
      grad.addColorStop(0, 'rgba(130, 136, 148, 0.24)');
      grad.addColorStop(0.75, 'rgba(110, 116, 128, 0.16)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Sun disc + corona halo
  const sunGroup = new THREE.Group();
  const sunDiscGeo = new THREE.SphereGeometry(13, 24, 24);
  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 1,
    fog: false,
    depthWrite: false
  });
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  const sunGlowTex = createGlowTexture(
    'rgba(255,250,220,0.95)',
    'rgba(255,220,150,0.35)',
    'rgba(255,180,90,0)'
  );
  const sunGlowMat = new THREE.SpriteMaterial({
    map: sunGlowTex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.9,
    fog: false,
    depthWrite: false
  });
  const sunGlow = new THREE.Sprite(sunGlowMat);
  sunGlow.scale.set(95, 95, 1);
  sunGroup.add(sunDisc, sunGlow);
  scene.add(sunGroup);

  // Moon disc + cool halo
  const moonGroup = new THREE.Group();
  const moonTex = createMoonTexture();
  const moonDiscGeo = new THREE.SphereGeometry(11, 24, 24);
  const moonDiscMat = new THREE.MeshBasicMaterial({
    color: 0xdce4f0,
    map: moonTex,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false
  });
  const moonDisc = new THREE.Mesh(moonDiscGeo, moonDiscMat);
  const moonGlowTex = createGlowTexture(
    'rgba(215,232,255,0.65)',
    'rgba(155,190,245,0.22)',
    'rgba(100,145,220,0)'
  );
  const moonGlowMat = new THREE.SpriteMaterial({
    map: moonGlowTex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false
  });
  const moonGlow = new THREE.Sprite(moonGlowMat);
  moonGlow.scale.set(66, 66, 1);
  moonGroup.add(moonDisc, moonGlow);
  scene.add(moonGroup);

  // 3D Billboard Cumulus Cloud Clusters (InstancedMesh + GLSL Billboard Shader)
  function createCloudPuffTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);

    // Susun ~14 gumpalan radial menjadi siluet awan cumulus yang tegas & lembut di tepinya
    const lobes = [
      [128, 134, 62, 0.92],
      [96, 138, 50, 0.85],
      [162, 138, 50, 0.85],
      [112, 102, 46, 0.88],
      [146, 104, 44, 0.86],
      [128, 86, 40, 0.84],
      [76, 152, 38, 0.72],
      [180, 152, 38, 0.72],
      [98, 160, 42, 0.76],
      [158, 160, 42, 0.76],
      [128, 158, 46, 0.80],
      [88, 118, 34, 0.70],
      [168, 118, 34, 0.70],
      [128, 118, 52, 0.65]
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

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function cloudRng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const puffRand = cloudRng(7741);
  const puffCenters = [];
  const puffScales = [];
  const puffMetas = [];

  // 26 gugusan awan cumulus 3D di ketinggian 88..142 m
  const clusterCount = 26;
  for (let c = 0; c < clusterCount; c++) {
    const cx = -320 + (c / clusterCount) * 640 + (puffRand() - 0.5) * 35;
    const cz = -240 + puffRand() * 600;
    const cy = 92 + puffRand() * 44;
    const clusterScale = 0.85 + puffRand() * 0.65;
    const speedFactor = 0.75 + puffRand() * 0.5;
    const puffsInCluster = 9 + Math.floor(puffRand() * 5);

    for (let p = 0; p < puffsInCluster; p++) {
      const isBase = p < Math.ceil(puffsInCluster * 0.45);
      const spreadX = (puffRand() - 0.5) * 38 * clusterScale;
      const spreadZ = (puffRand() - 0.5) * 20 * clusterScale;
      const heightNorm = isBase ? puffRand() * 0.35 : 0.42 + puffRand() * 0.58;
      const spreadY = heightNorm * 14 * clusterScale;

      const w = (isBase ? 26 + puffRand() * 20 : 20 + puffRand() * 18) * clusterScale;
      const h = (isBase ? 16 + puffRand() * 10 : 18 + puffRand() * 15) * clusterScale;

      puffCenters.push(cx + spreadX, cy + spreadY, cz + spreadZ);
      puffScales.push(w, h);
      puffMetas.push(heightNorm, (puffRand() - 0.5) * 0.55, speedFactor);
    }
  }

  const baseQuad = new THREE.PlaneGeometry(1, 1);
  const cloudGeo = new THREE.InstancedBufferGeometry();
  cloudGeo.index = baseQuad.index;
  cloudGeo.attributes.position = baseQuad.attributes.position;
  cloudGeo.attributes.uv = baseQuad.attributes.uv;
  cloudGeo.instanceCount = puffScales.length / 2;
  cloudGeo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(new Float32Array(puffCenters), 3));
  cloudGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(new Float32Array(puffScales), 2));
  cloudGeo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(new Float32Array(puffMetas), 3));
  baseQuad.dispose();

  const cloudPuffTex = createCloudPuffTexture();
  const cloudUniforms = {
    uTime: { value: 0 },
    uMap: { value: cloudPuffTex },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uShadowColor: { value: new THREE.Color(0x9fb5cc) },
    uSunTint: { value: new THREE.Color(0xffe6bd) },
    uOpacity: { value: 0.9 }
  };

  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    vertexShader: /* glsl */ `
      attribute vec3 aCenter;
      attribute vec2 aScale;
      attribute vec3 aMeta;

      uniform float uTime;

      varying vec2 vUv;
      varying float vHeight;
      varying vec3 vWorldDir;
      varying float vEdgeFade;

      void main() {
        vUv = uv;
        vHeight = clamp(aMeta.x * 0.65 + uv.y * 0.35, 0.0, 1.0);

        float worldX = mod(aCenter.x + uTime * 1.4 * aMeta.z + 360.0, 720.0) - 360.0;
        vec3 center = vec3(worldX, aCenter.y, aCenter.z);
        vEdgeFade = smoothstep(355.0, 285.0, abs(worldX));

        float c = cos(aMeta.y);
        float s = sin(aMeta.y);
        vec2 local = position.xy * aScale;
        vec2 rot = vec2(local.x * c - local.y * s, local.x * s + local.y * c);

        vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 worldPos = center + camRight * rot.x + camUp * rot.y;

        vWorldDir = normalize(worldPos - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      uniform vec3 uCloudColor;
      uniform vec3 uShadowColor;
      uniform vec3 uSunTint;
      uniform float uOpacity;

      varying vec2 vUv;
      varying float vHeight;
      varying vec3 vWorldDir;
      varying float vEdgeFade;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float alpha = tex.a * uOpacity * vEdgeFade;
        if (alpha < 0.01) discard;

        float shade = smoothstep(0.15, 0.85, vHeight);
        vec3 col = mix(uShadowColor, uCloudColor, shade);

        float sunAlign = pow(max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0), 5.0);
        col += uSunTint * sunAlign * 0.32;

        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  cloudMesh.frustumCulled = false;
  cloudMesh.renderOrder = 1;
  sky.renderOrder = -2;
  sunGroup.renderOrder = 0;
  moonGroup.renderOrder = 0;
  scene.add(cloudMesh);

  const starCount = 450;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.05 + Math.random() * 0.95); // y > 0 dome
    const r = 420;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe8f1ff,
    size: 1.6,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -1;
  scene.add(stars);

  // --- 3. Fog ---
  const walkFog = new THREE.Fog(0xb6cbd7, 75, 290);
  scene.fog = walkFog;

  // --- 4. Multi-Type Lights ---
  const hemi = new THREE.HemisphereLight(0xdceeff, 0x898371, 1.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1df, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -65,
    right: 65,
    bottom: -65,
    top: 65,
    near: 1,
    far: 220
  });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0002;
  sun.shadow.autoUpdate = false;
  sun.target.position.set(0, 0, 12);
  scene.add(sun, sun.target);

  // 4 SpotLight di bawah kanopi atap tribun (menghadap lapangan)
  const floodSpots = [-14, -4.8, 4.8, 14].map((x) => {
    const spot = new THREE.SpotLight(0xfff2dc, 0, 115, Math.PI * 0.36, 0.65, 1.35);
    spot.position.set(x, 10.0, 4.6);
    spot.target.position.set(x * 1.15, 0, 26);
    spot.castShadow = false;
    scene.add(spot, spot.target);
    return spot;
  });

  // 3 PointLight di bawah atap / area lobi & tempat duduk
  const lobbyPoints = [-11, 0, 11].map((x) => {
    const pt = new THREE.PointLight(0xffe8c4, 0, 22, 1.6);
    pt.position.set(x, 4.1, 3.6);
    scene.add(pt);
    return pt;
  });

  // --- 5. PBR Material Polish & Koleksi Material Reflektor Lampu ---
  const reflectorMaterials = [];
  const seenReflectors = new Set();

  function polishAssetMaterials(root) {
    const metallicNames = new Set([
      'Bingkai jendela aluminium',
      'Talang dan sambungan baja',
      'Besi pipa biru muda'
    ]);

    root.traverse((obj) => {
      if (!obj.isMesh) return;

      // Cari root assetId terdekat
      let assetId = '';
      for (let node = obj; node; node = node.parent) {
        if (node.userData?.assetId) {
          assetId = node.userData.assetId;
          break;
        }
      }

      // Lantai keramik hijau lobi tengah: clone material agar lantai beton lain tidak berubah
      if (obj.name === 'Lantai pintu tengah' && obj.material && !Array.isArray(obj.material)) {
        const cloned = obj.material.clone();
        cloned.color.set('#8fb3a2');
        cloned.roughness = 0.22;
        cloned.metalness = 0.05;
        cloned.envMapIntensity = 1.15;
        obj.material = cloned;
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;

        if (m.name === 'Reflektor lampu stadion' && !seenReflectors.has(m)) {
          seenReflectors.add(m);
          reflectorMaterials.push(m);
        }

        if (m.name === 'Kaca gelap') {
          m.roughness = 0.08;
          m.metalness = 0.15;
          m.envMapIntensity = 1.6;
        } else if (metallicNames.has(m.name)) {
          m.metalness = Math.max(m.metalness ?? 0, 0.55);
          m.roughness = Math.min(m.roughness ?? 0.5, 0.38);
          m.envMapIntensity = 1.2;
        }

        if (assetId === 'gawang') {
          const isFrame = !m.transparent && (m.roughness === undefined || m.roughness < 0.8);
          if (isFrame) {
            m.metalness = 0.35;
            m.roughness = 0.42;
            m.envMapIntensity = 1.05;
          }
        } else if (assetId === 'dugout') {
          const hex = m.color?.getHex?.() ?? 0;
          const isBlue = (hex & 0xff) > ((hex >> 16) & 0xff) + 40;
          if (isBlue) {
            m.roughness = 0.35;
            m.metalness = 0.1;
            m.envMapIntensity = 1.1;
          } else {
            m.metalness = 0.35;
            m.roughness = 0.42;
            m.envMapIntensity = 1.05;
          }
        }
      }
    });
  }

  polishAssetMaterials(model);

  // --- 6. Kalkulasi Warna & Posisi Berdasarkan Waktu ---
  const sunVec = new THREE.Vector3();
  const moonVec = new THREE.Vector3();
  const cDaySky = new THREE.Color(0xdceeff);
  const cSunsetSky = new THREE.Color(0xffb478);
  const cNightSky = new THREE.Color(0x1b2b48);
  const cDayGround = new THREE.Color(0x898371);
  const cNightGround = new THREE.Color(0x101722);
  const cDaySun = new THREE.Color(0xfff4e0);
  const cSunsetSun = new THREE.Color(0xff8e47);
  const cSunDiscDay = new THREE.Color(0xfffbe8);
  const cSunDiscSunset = new THREE.Color(0xffb56b);
  const cMoon = new THREE.Color(0x8aa8d6);
  const cFogDay = new THREE.Color(0xb6cbd7);
  const cFogSunset = new THREE.Color(0xd89f78);
  const cFogNight = new THREE.Color(0x0c1424);
  const cCloudDay = new THREE.Color(0xffffff);
  const cCloudSunset = new THREE.Color(0xffd2a1);
  const cCloudNight = new THREE.Color(0x2a3b58);
  const cCloudShadowDay = new THREE.Color(0x9fb5cc);
  const cCloudShadowSunset = new THREE.Color(0x8f5e6e);
  const cCloudShadowNight = new THREE.Color(0x131d2f);

  function apply() {
    // 06:00 terbit (0 deg), 12:00 puncak (~68 deg), 18:00 terbenam (0 deg)
    const hourAngle = ((state.time - 6) / 12) * Math.PI;
    const elevation = Math.sin(hourAngle) * 1.18; // radian (-1.18 .. +1.18)
    const azimuth = ((state.time - 6) / 24) * Math.PI * 2 - Math.PI * 0.65;

    const phi = Math.PI * 0.5 - elevation;
    sunVec.setFromSphericalCoords(1, phi, azimuth);
    skyUniforms.sunPosition.value.copy(sunVec);
    cloudUniforms.uSunDir.value.copy(sunVec);

    const elevDeg = THREE.MathUtils.radToDeg(elevation);
    const dayFactor = THREE.MathUtils.smoothstep(elevDeg, -4, 18); // 0 malam -> 1 siang
    const sunsetFactor = Math.max(0, 1 - Math.abs(elevDeg - 4) / 12) * THREE.MathUtils.smoothstep(elevDeg, -6, 2);
    const nightFactor = 1 - THREE.MathUtils.smoothstep(elevDeg, -8, 2);

    // Sky scattering
    skyUniforms.turbidity.value = THREE.MathUtils.lerp(4.5, 9.5, sunsetFactor);
    skyUniforms.rayleigh.value = THREE.MathUtils.lerp(1.5, 3.2, sunsetFactor);
    skyUniforms.mieCoefficient.value = THREE.MathUtils.lerp(0.005, 0.014, sunsetFactor);

    // Visible Sun (disc + corona)
    const sunVis = THREE.MathUtils.smoothstep(elevDeg, -2, 3);
    sunGroup.position.copy(sunVec).multiplyScalar(350);
    sunGroup.visible = sunVis > 0.01;
    sunDiscMat.color.copy(cSunDiscDay).lerp(cSunDiscSunset, sunsetFactor);
    sunDiscMat.opacity = sunVis;
    sunGlowMat.color.copy(cSunDiscDay).lerp(cSunDiscSunset, sunsetFactor);
    sunGlowMat.opacity = sunVis * 0.92;

    // Visible Moon (arcing across -Z sky above grandstand at night)
    const nightOffset = state.time >= 12 ? state.time - 24 : state.time; // -12..+12 around midnight
    const moonVis = 1 - THREE.MathUtils.smoothstep(elevDeg, -4, 1);
    moonVec.set(
      0.28 + Math.sin(nightOffset * 0.16) * 0.32,
      Math.max(0.24, 0.56 - Math.abs(nightOffset) * 0.035),
      -0.78
    ).normalize();
    moonGroup.position.copy(moonVec).multiplyScalar(350);
    moonGroup.visible = moonVis > 0.01;
    moonDiscMat.opacity = moonVis * 0.96;
    moonGlowMat.opacity = moonVis * 0.48;

    // Procedural 3D Billboard Cumulus Clouds
    cloudUniforms.uCloudColor.value.copy(cCloudNight).lerp(cCloudDay, dayFactor).lerp(cCloudSunset, sunsetFactor * 0.85);
    cloudUniforms.uShadowColor.value.copy(cCloudShadowNight).lerp(cCloudShadowDay, dayFactor).lerp(cCloudShadowSunset, sunsetFactor * 0.75);
    cloudUniforms.uSunTint.value.copy(cSunDiscDay).lerp(cSunsetSun, sunsetFactor).multiplyScalar(0.35 + 0.65 * dayFactor);
    cloudUniforms.uOpacity.value = THREE.MathUtils.lerp(0.42, 0.90, dayFactor);

    // Stars
    starMat.opacity = nightFactor * 0.88;
    stars.visible = starMat.opacity > 0.01;

    // DirectionalLight (matahari siang, bulan malam)
    sun.castShadow = state.shadows;
    if (elevDeg >= -2) {
      sun.position.copy(sunVec).multiplyScalar(95);
      sun.color.copy(cDaySun).lerp(cSunsetSun, sunsetFactor);
      sun.intensity = (0.35 + dayFactor * 2.35) * state.sunMultiplier;
    } else {
      sun.position.copy(moonVec).multiplyScalar(95);
      sun.color.copy(cMoon);
      sun.intensity = 0.45 * state.sunMultiplier;
    }
    sun.shadow.needsUpdate = true;

    // HemisphereLight
    hemi.color.copy(cNightSky).lerp(cDaySky, dayFactor).lerp(cSunsetSky, sunsetFactor * 0.45);
    hemi.groundColor.copy(cNightGround).lerp(cDayGround, dayFactor);
    hemi.intensity = (0.32 + dayFactor * 1.55) * (0.65 + 0.35 * state.sunMultiplier);

    // Environment & Exposure
    scene.environmentIntensity = THREE.MathUtils.lerp(0.22, 0.75, dayFactor);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.18, dayFactor);

    // Fog
    walkFog.color.copy(cFogNight).lerp(cFogDay, dayFactor).lerp(cFogSunset, sunsetFactor * 0.65);

    // Floodlights & Lobby PointLights
    let floodStrength = 0;
    if (state.floodlights === 'on') {
      floodStrength = 1;
    } else if (state.floodlights === 'auto') {
      floodStrength = 1 - THREE.MathUtils.smoothstep(elevDeg, -2, 12);
    }

    const spotIntensity = floodStrength * 145 * state.sunMultiplier;
    for (const spot of floodSpots) {
      spot.intensity = spotIntensity;
      spot.visible = spotIntensity > 0.1;
    }

    const pointIntensity = floodStrength * 18 * state.sunMultiplier;
    for (const pt of lobbyPoints) {
      pt.intensity = pointIntensity;
      pt.visible = pointIntensity > 0.05;
    }

    // Emissive mesh reflektor lampu stadion
    for (const m of reflectorMaterials) {
      if (floodStrength > 0.05) {
        m.emissive.setHex(0xfff1cc);
        m.emissiveIntensity = floodStrength * 3.2;
      } else {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }
  }

  function setTime(hours) {
    state.time = ((Number(hours) % 24) + 24) % 24;
    apply();
  }

  function setSunMultiplier(value) {
    state.sunMultiplier = THREE.MathUtils.clamp(Number(value), 0.2, 2.0);
    apply();
  }

  function setFloodlights(mode) {
    state.floodlights = mode;
    apply();
  }

  function setShadows(enabled) {
    state.shadows = Boolean(enabled);
    apply();
  }

  function setAutoCycle(enabled) {
    state.autoCycle = Boolean(enabled);
  }

  function update(dt) {
    if (dt <= 0) return state.time;
    cloudUniforms.uTime.value += dt;
    if (!state.autoCycle) return state.time;
    state.time = (state.time + dt * 0.45) % 24;
    apply();
    return state.time;
  }

  function getFog() {
    return walkFog;
  }

  function dispose() {
    envTarget.dispose();
    pmrem.dispose();
    starGeo.dispose();
    starMat.dispose();
    sunDiscGeo.dispose();
    sunDiscMat.dispose();
    sunGlowTex.dispose();
    sunGlowMat.dispose();
    moonDiscGeo.dispose();
    moonDiscMat.dispose();
    moonTex.dispose();
    moonGlowTex.dispose();
    moonGlowMat.dispose();
    cloudPuffTex.dispose();
    cloudGeo.dispose();
    cloudMat.dispose();
  }

  apply();

  return {
    state,
    setTime,
    setSunMultiplier,
    setFloodlights,
    setShadows,
    setAutoCycle,
    apply,
    update,
    getFog,
    dispose
  };
}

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

  // Animated procedural GLSL cloud dome
  const cloudGeo = new THREE.SphereGeometry(360, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const cloudUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uShadowColor: { value: new THREE.Color(0x9fb5cc) },
    uSunTint: { value: new THREE.Color(0xffe6bd) },
    uOpacity: { value: 0.84 }
  };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uCloudColor;
      uniform vec3 uShadowColor;
      uniform vec3 uSunTint;
      uniform float uOpacity;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p = rot * p * 2.04 + vec2(17.1, 31.7);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        if (dir.y < 0.02) discard;

        vec2 uv = dir.xz / (dir.y + 0.16);
        vec2 drift = vec2(uTime, uTime * 0.42);
        float n1 = fbm(uv * 1.15 + drift);
        float n2 = fbm(uv * 2.35 - drift * 0.6 + vec2(4.2, 8.9));
        float density = mix(n1, n2, 0.35);

        float alpha = smoothstep(0.46, 0.78, density);
        float horizonFade = smoothstep(0.03, 0.22, dir.y);
        alpha *= horizonFade * uOpacity;
        if (alpha < 0.005) discard;

        float shade = smoothstep(0.45, 0.82, density);
        vec3 col = mix(uShadowColor, uCloudColor, shade);

        float sunAlign = pow(max(dot(dir, normalize(uSunDir)), 0.0), 6.0);
        col += uSunTint * sunAlign * 0.38;

        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const cloudDome = new THREE.Mesh(cloudGeo, cloudMat);
  cloudDome.renderOrder = 1;
  sky.renderOrder = -2;
  sunGroup.renderOrder = 0;
  moonGroup.renderOrder = 0;
  scene.add(cloudDome);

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

    // Procedural GLSL Clouds
    cloudUniforms.uCloudColor.value.copy(cCloudNight).lerp(cCloudDay, dayFactor).lerp(cCloudSunset, sunsetFactor * 0.85);
    cloudUniforms.uShadowColor.value.copy(cCloudShadowNight).lerp(cCloudShadowDay, dayFactor).lerp(cCloudShadowSunset, sunsetFactor * 0.75);
    cloudUniforms.uSunTint.value.copy(cSunDiscDay).lerp(cSunsetSun, sunsetFactor).multiplyScalar(0.35 + 0.65 * dayFactor);
    cloudUniforms.uOpacity.value = THREE.MathUtils.lerp(0.34, 0.84, dayFactor);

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
    cloudUniforms.uTime.value += dt * 0.015;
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

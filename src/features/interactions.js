/**
 * Interaksi objek hierarkis (parent–child) & fisika sederhana:
 * 1. Pintu tribun berengsel (pivot Group parent–child) yang dapat dibuka–tutup dengan F.
 * 2. Bola sepak yang dapat digiring (dribble) saat berjalan dekat dan ditendang dengan F.
 */
export function createInteractionSystem({ THREE, model, environment, showNotice = () => {} }) {
  const doorSpecs = new Map([
    ['Daun pintu hijau kanan A', { side: 'min', openAngle: -1.42, label: 'Pintu ruang kanan A' }],
    ['Daun pintu hijau kanan B', { side: 'max', openAngle: 1.42, label: 'Pintu ruang kanan B' }],
    ['Daun pintu hijau kiri A', { side: 'min', openAngle: -1.42, label: 'Pintu ruang kiri A' }],
    ['Daun pintu hijau kiri B', { side: 'max', openAngle: 1.42, label: 'Pintu ruang kiri B' }],
    ['Daun pintu belakang kanan', { side: 'max', openAngle: -1.42, label: 'Pintu lobi belakang kanan' }],
    ['Daun pintu belakang kiri', { side: 'min', openAngle: 1.42, label: 'Pintu lobi belakang kiri' }]
  ]);

  const doors = [];
  const tempVec = new THREE.Vector3();

  // Bangun hierarki pivot engsel (parent -> pivot Group -> door mesh/group)
  const doorNodes = [];
  model.traverse((obj) => {
    const normalizedName = obj.name.replace(/_/g, ' ');
    if (doorSpecs.has(normalizedName)) {
      doorNodes.push({ door: obj, spec: doorSpecs.get(normalizedName), name: normalizedName });
    }
  });

  for (const { door, spec, name } of doorNodes) {
    const parent = door.parent;
    if (!parent) continue;

    const openAngle = Math.abs(door.rotation.y) > 0.1 ? door.rotation.y : spec.openAngle;
    const startOpen = Math.abs(door.rotation.y) > 0.1;

    const pivot = new THREE.Group();
    pivot.name = `Engsel_${name}`;
    pivot.position.copy(door.position);
    pivot.rotation.y = startOpen ? openAngle : 0;
    parent.add(pivot);

    // Reparent daun pintu (Mesh atau Group multi-material) ke dalam pivot engsel
    door.position.set(0, 0, 0);
    door.rotation.set(0, 0, 0);
    pivot.add(door);
    pivot.updateMatrixWorld(true);

    const worldPos = new THREE.Vector3();
    pivot.getWorldPosition(worldPos);
    doors.push({
      label: spec.label,
      pivot,
      open: startOpen,
      angle: startOpen ? openAngle : 0,
      targetAngle: startOpen ? openAngle : 0,
      openAngle,
      worldPos
    });
  }

  // Bola sepak interaktif
  const ball = environment?.group?.getObjectByName('BolaSepak') || null;
  const ballRadius = 0.115;
  const ballVel = new THREE.Vector3();
  const rollAxis = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const deltaVec = new THREE.Vector3();

  function findNearestDoor(playerPos, maxDist = 5.0) {
    let best = null;
    let bestDist = maxDist;
    for (const d of doors) {
      const dist = d.worldPos.distanceTo(playerPos);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    return best;
  }

  function getNearestPrompt(playerPos) {
    if (findNearestDoor(playerPos, 5.0)) {
      return 'Tekan F · Buka/tutup pintu';
    }
    if (ball) {
      const dx = ball.position.x - playerPos.x;
      const dz = ball.position.z - playerPos.z;
      if (Math.hypot(dx, dz) < 3.5) {
        return 'Tekan F · Tendang bola';
      }
    }
    return '';
  }

  function triggerNearest(playerPos, playerForward) {
    const door = findNearestDoor(playerPos, 5.0);
    if (door) {
      door.open = !door.open;
      door.targetAngle = door.open ? door.openAngle : 0;
      showNotice(`${door.label} ${door.open ? 'dibuka' : 'ditutup'}.`);
      return true;
    }
    if (ball) {
      const dx = ball.position.x - playerPos.x;
      const dz = ball.position.z - playerPos.z;
      if (Math.hypot(dx, dz) < 3.5) {
        tempVec.copy(playerForward).setY(0);
        if (tempVec.lengthSq() < 0.001) tempVec.set(dx, 0, dz);
        tempVec.normalize();
        ballVel.copy(tempVec).multiplyScalar(11.5);
        showNotice('Bola ditendang!');
        return true;
      }
    }
    return false;
  }

  function update(dt, playerPos, isWalkMode) {
    if (dt <= 0) return;

    // Animasi engsel pintu (parent-child rotation)
    const k = 1 - Math.exp(-9 * dt);
    for (const d of doors) {
      if (Math.abs(d.angle - d.targetAngle) > 0.001) {
        d.angle += (d.targetAngle - d.angle) * k;
        d.pivot.rotation.y = d.angle;
      }
    }

    // Fisika sederhana & rotasi menggelinding bola sepak
    if (ball) {
      if (isWalkMode && playerPos) {
        const dx = ball.position.x - playerPos.x;
        const dz = ball.position.z - playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01 && dist < 1.05 && Math.abs(playerPos.y - ball.position.y) < 1.6) {
          const push = (1.05 - dist) * 6.5;
          ballVel.x += (dx / dist) * push;
          ballVel.z += (dz / dist) * push;
        }
      }

      const speed = ballVel.length();
      if (speed > 0.02) {
        deltaVec.copy(ballVel).multiplyScalar(dt);
        ball.position.add(deltaVec);

        // Pantulan lembut pada batas lapangan 102 x 70 m
        if (ball.position.x < -52.0) { ball.position.x = -52.0; ballVel.x = Math.abs(ballVel.x) * 0.6; }
        if (ball.position.x > 48.5) { ball.position.x = 48.5; ballVel.x = -Math.abs(ballVel.x) * 0.6; }
        if (ball.position.z < 27.5) { ball.position.z = 27.5; ballVel.z = Math.abs(ballVel.z) * 0.6; }
        if (ball.position.z > 96.5) { ball.position.z = 96.5; ballVel.z = -Math.abs(ballVel.z) * 0.6; }

        // Putar bola sesuai arah gelinding
        const distMoved = deltaVec.length();
        rollAxis.crossVectors(up, deltaVec).normalize();
        if (rollAxis.lengthSq() > 0.5) {
          ball.rotateOnWorldAxis(rollAxis, distMoved / ballRadius);
        }

        ballVel.multiplyScalar(Math.exp(-1.55 * dt));
      } else {
        ballVel.set(0, 0, 0);
      }
    }
  }

  return {
    getNearestPrompt,
    triggerNearest,
    update
  };
}

import * as THREE from 'three';
import { SpaceTheme } from '../context/ThemeContext';

export interface VimanaRig {
  root: THREE.Group;
  craft: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  coreCrystal: THREE.Mesh;
  trailPoints: THREE.Points;
  update: (
    time: number,
    dt: number,
    targetPos: THREE.Vector3,
    lookAtPos: THREE.Vector3,
    theme: SpaceTheme
  ) => void;
  setTheme: (theme: SpaceTheme) => void;
  dispose: () => void;
}

const TRAIL_COUNT = 56;

export function createGoldenVimana(initialTheme: SpaceTheme): VimanaRig {
  const root = new THREE.Group();
  const craft = new THREE.Group();
  craft.position.set(0, 6, 12);
  root.add(craft);

  const isDark = initialTheme === 'dark';

  // Materials
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: isDark ? 0x78350f : 0x451a03,
    emissiveIntensity: isDark ? 0.35 : 0.15,
    metalness: 0.85,
    roughness: 0.22,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.78,
    roughness: 0.3,
  });

  const energyMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0x38bdf8 : 0x0284c7,
    toneMapped: false,
  });

  const canopyMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x7dd3fc : 0x0369a1,
    emissive: isDark ? 0x0ea5e9 : 0x0284c7,
    emissiveIntensity: isDark ? 0.9 : 0.45,
    metalness: 0.2,
    roughness: 0.15,
  });

  // 1. Sleek tapered golden hull (pointing +Z forward)
  const hullGeo = new THREE.ConeGeometry(0.32, 1.35, 8);
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, goldMat);
  craft.add(hull);

  // Rear thruster nozzle bell
  const nozzleGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.28, 12);
  nozzleGeo.rotateX(Math.PI / 2);
  const nozzle = new THREE.Mesh(nozzleGeo, bronzeMat);
  nozzle.position.z = -0.66;
  craft.add(nozzle);

  // Glowing thruster jewel
  const thrusterGlowGeo = new THREE.SphereGeometry(0.15, 16, 16);
  const thrusterGlow = new THREE.Mesh(thrusterGlowGeo, energyMat);
  thrusterGlow.position.z = -0.78;
  craft.add(thrusterGlow);

  // 2. Stepped Vedic Vimana canopy & dorsal spire
  const canopyGeo = new THREE.OctahedronGeometry(0.22, 1);
  canopyGeo.scale(0.95, 0.65, 1.45);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.17, 0.08);
  craft.add(canopy);

  const spireGeo = new THREE.ConeGeometry(0.12, 0.42, 4);
  const spire = new THREE.Mesh(spireGeo, goldMat);
  spire.position.set(0, 0.36, -0.05);
  craft.add(spire);

  // 3. Swept Lotus-Chakra Wings
  const wingShape = new THREE.BoxGeometry(1.55, 0.04, 0.42);
  const wings = new THREE.Mesh(wingShape, goldMat);
  wings.position.set(0, -0.02, -0.15);
  craft.add(wings);

  const wingTrimGeo = new THREE.BoxGeometry(1.6, 0.055, 0.07);
  const wingTrim = new THREE.Mesh(wingTrimGeo, energyMat);
  wingTrim.position.set(0, -0.02, -0.34);
  craft.add(wingTrim);

  // 4. Counter-Rotating Brass Astrolabe Gyro Rings around core
  const outerRingGeo = new THREE.TorusGeometry(0.68, 0.032, 12, 48);
  const outerRing = new THREE.Mesh(outerRingGeo, goldMat);
  outerRing.rotation.x = Math.PI / 3;
  craft.add(outerRing);

  const innerRingGeo = new THREE.TorusGeometry(0.52, 0.024, 12, 40);
  const innerRing = new THREE.Mesh(innerRingGeo, energyMat);
  innerRing.rotation.y = Math.PI / 4;
  craft.add(innerRing);

  // 5. Stardust Ion Thruster Trail (world space inside root? Keep in root's parent scene coords!)
  // We store trail positions in local space of `root` while moving `craft`?
  // Better: attach `trailPoints` to `root` and keep `craft` at `root`? No: keep `root` at origin, move `craft` in world coords!
  // Let's make `root` stay at (0,0,0) and move `craft` directly so `trailPoints` lives cleanly in scene space!
  const trailPositions = new Float32Array(TRAIL_COUNT * 3);
  const trailColors = new Float32Array(TRAIL_COUNT * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));

  const trailMat = new THREE.PointsMaterial({
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: isDark ? 0.9 : 0.78,
    blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  root.add(trailPoints);

  const history: THREE.Vector3[] = [];
  const prevPos = new THREE.Vector3(0, 6, 12);
  let trailDarkColor = new THREE.Color(0x38bdf8);
  let trailGoldColor = new THREE.Color(0xfbbf24);

  const setTheme = (theme: SpaceTheme) => {
    const dark = theme === 'dark';
    goldMat.emissive.setHex(dark ? 0x78350f : 0x451a03);
    goldMat.emissiveIntensity = dark ? 0.35 : 0.15;
    energyMat.color.setHex(dark ? 0x38bdf8 : 0x0284c7);
    canopyMat.color.setHex(dark ? 0x7dd3fc : 0x0369a1);
    canopyMat.emissive.setHex(dark ? 0x0ea5e9 : 0x0284c7);
    canopyMat.emissiveIntensity = dark ? 0.9 : 0.45;
    trailMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    trailMat.opacity = dark ? 0.9 : 0.8;
    trailDarkColor = new THREE.Color(dark ? 0x38bdf8 : 0x0284c7);
    trailGoldColor = new THREE.Color(dark ? 0xfbbf24 : 0xd97706);
    trailMat.needsUpdate = true;
  };

  const sternLocal = new THREE.Vector3(0, 0, -0.82);
  const sternWorld = new THREE.Vector3();
  const velocityVec = new THREE.Vector3();
  const targetLookVec = new THREE.Vector3();

  const update = (
    time: number,
    dt: number,
    targetPos: THREE.Vector3,
    lookAtPos: THREE.Vector3,
    theme: SpaceTheme
  ) => {
    const lerpFactor = 1 - Math.exp(-Math.min(dt, 0.1) * 5.2);
    craft.position.lerp(targetPos, lerpFactor);

    // Subtle floating bob & banking along motion
    velocityVec.subVectors(craft.position, prevPos);
    prevPos.copy(craft.position);

    targetLookVec.copy(lookAtPos);
    craft.lookAt(targetLookVec);
    craft.rotateZ(Math.sin(time * 2.1) * 0.08 + THREE.MathUtils.clamp(-velocityVec.x * 0.9, -0.35, 0.35));

    // Spin Astrolabe gyro rings
    outerRing.rotation.z += dt * 1.35;
    outerRing.rotation.y += dt * 0.55;
    innerRing.rotation.x -= dt * 1.9;
    innerRing.rotation.z -= dt * 0.8;

    // Emit stern stardust trail
    sternWorld.copy(sternLocal).applyMatrix4(craft.matrixWorld);
    history.unshift(sternWorld.clone());
    if (history.length > TRAIL_COUNT) {
      history.length = TRAIL_COUNT;
    }

    const posAttr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = trailGeo.getAttribute('color') as THREE.BufferAttribute;
    const isDarkMode = theme === 'dark';

    for (let i = 0; i < TRAIL_COUNT; i++) {
      const p = history[Math.min(i, history.length - 1)] || sternWorld;
      const jitter = (i / TRAIL_COUNT) * 0.08;
      posAttr.setXYZ(
        i,
        p.x + Math.sin(time * 6 + i) * jitter,
        p.y + Math.cos(time * 5 + i) * jitter,
        p.z
      );
      const t = 1 - i / TRAIL_COUNT;
      const fade = t * t * (isDarkMode ? 1.0 : 0.85);
      const c = i % 2 === 0 ? trailDarkColor : trailGoldColor;
      colAttr.setXYZ(i, c.r * fade, c.g * fade, c.b * fade);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };

  const dispose = () => {
    hullGeo.dispose();
    nozzleGeo.dispose();
    thrusterGlowGeo.dispose();
    canopyGeo.dispose();
    spireGeo.dispose();
    wingShape.dispose();
    wingTrimGeo.dispose();
    outerRingGeo.dispose();
    innerRingGeo.dispose();
    trailGeo.dispose();
    goldMat.dispose();
    bronzeMat.dispose();
    energyMat.dispose();
    canopyMat.dispose();
    trailMat.dispose();
  };

  return {
    root,
    craft,
    outerRing,
    innerRing,
    coreCrystal: thrusterGlow,
    trailPoints,
    update,
    setTheme,
    dispose,
  };
}

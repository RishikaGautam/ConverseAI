import { useEffect, useRef } from "react";
import * as THREE from "three";

const STATE_COLOR = {
  idle:      0x8b5cf6,
  speaking:  0x4ade80,
  listening: 0xf97316,
  thinking:  0x60a5fa,
};

function makeGlowMat(hex) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(hex),
    emissiveIntensity: 2.5,
    metalness: 0,
    roughness: 0.1,
  });
}

export default function RobotScene({ state = "idle" }) {
  const mountRef = useRef(null);
  const stateRef = useRef(state);

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // ── Renderer (created before we know the size) ──
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x090912, 1);
    mount.appendChild(renderer.domElement);

    // ── Scene ────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog   = new THREE.FogExp2(0x090912, 0.1);

    // ── Camera ───────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.6, 4.5);
    camera.lookAt(0, 0.2, 0);

    // ── Lighting (bright enough to see the dark robot) ──
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const key = new THREE.DirectionalLight(0xffffff, 3.5);
    key.position.set(3, 6, 5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x6688ff, 1.5);
    fill.position.set(-3, 1, 4);
    scene.add(fill);

    const back = new THREE.DirectionalLight(0x4422aa, 1.0);
    back.position.set(0, -2, -4);
    scene.add(back);

    const eyeLight = new THREE.PointLight(STATE_COLOR.idle, 6, 4);
    eyeLight.position.set(0, 0.2, 1.2);
    scene.add(eyeLight);

    // ── Materials (slightly lighter so lighting shows) ──
    const bodyMat   = new THREE.MeshStandardMaterial({ color: 0x2e2e48, metalness: 0.5, roughness: 0.5 });
    const darkMat   = new THREE.MeshStandardMaterial({ color: 0x141428, metalness: 0.7, roughness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x3c3c5e, metalness: 0.6, roughness: 0.4 });

    // ── Robot ────────────────────────────────────────
    const robotGroup = new THREE.Group();
    robotGroup.position.y = 0.2;
    scene.add(robotGroup);

    const headGroup = new THREE.Group();
    robotGroup.add(headGroup);

    // Head block
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 0.95, 2, 2, 2), bodyMat);
    headGroup.add(head);

    // Top groove
    const topGroove = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.75), darkMat);
    topGroove.position.set(0, 0.55, 0);
    headGroup.add(topGroove);

    // Visor bar
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.2, 0.065), darkMat);
    visor.position.set(0, 0.14, 0.48);
    headGroup.add(visor);

    // Eye sockets
    const socketGeo = new THREE.BoxGeometry(0.28, 0.24, 0.1);
    const mkSocket  = (x) => {
      const s = new THREE.Mesh(socketGeo, darkMat);
      s.position.set(x, 0.14, 0.44);
      headGroup.add(s);
    };
    mkSocket(-0.3); mkSocket(0.3);

    // Glowing eye spheres (separate materials for independent intensity)
    const lEyeMat = makeGlowMat(STATE_COLOR.idle);
    const rEyeMat = makeGlowMat(STATE_COLOR.idle);
    const lEye    = new THREE.Mesh(new THREE.SphereGeometry(0.092, 20, 20), lEyeMat);
    const rEye    = new THREE.Mesh(new THREE.SphereGeometry(0.092, 20, 20), rEyeMat);
    lEye.position.set(-0.3, 0.14, 0.51);
    rEye.position.set( 0.3, 0.14, 0.51);
    headGroup.add(lEye, rEye);

    // Eye glow halos
    const haloGeo = new THREE.SphereGeometry(0.16, 12, 12);
    const lHalo   = new THREE.Mesh(haloGeo,
      new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.12, depthWrite: false }));
    const rHalo   = new THREE.Mesh(haloGeo,
      new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.12, depthWrite: false }));
    lHalo.position.copy(lEye.position);
    rHalo.position.copy(rEye.position);
    headGroup.add(lHalo, rHalo);

    // Mouth slot
    const mouthSlot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.09), darkMat);
    mouthSlot.position.set(0, -0.24, 0.45);
    headGroup.add(mouthSlot);

    // Mouth LED bars
    const mouthBars = Array.from({ length: 5 }, (_, i) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.02), makeGlowMat(STATE_COLOR.idle));
      bar.position.set(-0.25 + i * 0.125, -0.24, 0.51);
      headGroup.add(bar);
      return bar;
    });

    // Ears
    const earGeo = new THREE.BoxGeometry(0.13, 0.55, 0.75);
    const mkEar  = (x) => {
      const e = new THREE.Mesh(earGeo, accentMat);
      e.position.set(x, 0.04, -0.02);
      headGroup.add(e);
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.38, 0.58), darkMat);
      groove.position.set(x * 1.1, 0.04, -0.02);
      headGroup.add(groove);
    };
    mkEar(-0.7); mkEar(0.7);

    // Antenna
    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 0.38, 8), accentMat);
    antBase.position.set(0, 0.73, 0);
    headGroup.add(antBase);
    const antTipMat = makeGlowMat(STATE_COLOR.idle);
    const antTip    = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), antTipMat);
    antTip.position.set(0, 0.98, 0);
    headGroup.add(antTip);
    const antHalo = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.12, depthWrite: false }));
    antHalo.position.copy(antTip.position);
    headGroup.add(antHalo);

    // Neck + chest
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.24, 8), accentMat);
    neck.position.set(0, -0.64, 0);
    robotGroup.add(neck);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.9), bodyMat);
    chest.position.set(0, -1.05, 0);
    robotGroup.add(chest);

    const chestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.055), darkMat);
    chestPanel.position.set(0, -1.0, 0.46);
    robotGroup.add(chestPanel);

    const chestLEDMat = makeGlowMat(STATE_COLOR.idle);
    const chestLED    = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.045, 0.03), chestLEDMat);
    chestLED.position.set(0, -0.96, 0.49);
    robotGroup.add(chestLED);

    const domGeo = new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    [-1.02, 1.02].forEach((x) => {
      const d = new THREE.Mesh(domGeo, accentMat);
      d.position.set(x, -0.88, 0.02);
      robotGroup.add(d);
    });

    // ── Particles ────────────────────────────────────
    const PARTICLE_N = 280;
    const pPos = new Float32Array(PARTICLE_N * 3);
    for (let i = 0; i < PARTICLE_N; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.random() * Math.PI;
      const r     = 1.6 + Math.random() * 2.2;
      pPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      pPos[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      pPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 1.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat      = new THREE.PointsMaterial({ color: STATE_COLOR.idle, size: 0.035, sizeAttenuation: true, transparent: true, opacity: 0.7 });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // ── Grid ─────────────────────────────────────────
    const grid = new THREE.GridHelper(16, 24, 0x2a2a4a, 0x1a1a2e);
    grid.position.y = -1.9;
    scene.add(grid);

    // ── Scan ring ────────────────────────────────────
    const ringMat  = new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.45, depthWrite: false });
    const scanRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.007, 8, 80), ringMat);
    scanRing.rotation.x = Math.PI / 2;
    scene.add(scanRing);

    // ── Animation loop ───────────────────────────────
    let frameId;
    let t = 0;

    function lerp(a, b, f) { return a + (b - a) * f; }

    function setGlowColor(mat, hex) {
      mat.emissive.setHex(hex);
    }

    function animate() {
      frameId = requestAnimationFrame(animate);
      t += 0.016;

      const s   = stateRef.current;
      const hex = STATE_COLOR[s] ?? STATE_COLOR.idle;
      const col = new THREE.Color(hex);

      robotGroup.position.y = 0.2 + Math.sin(t * 0.9) * 0.055;
      robotGroup.rotation.y = Math.sin(t * 0.4) * 0.07;

      setGlowColor(lEyeMat,     hex);
      setGlowColor(rEyeMat,     hex);
      setGlowColor(antTipMat,   hex);
      setGlowColor(chestLEDMat, hex);
      lHalo.material.color.copy(col);
      rHalo.material.color.copy(col);
      antHalo.material.color.copy(col);
      eyeLight.color.copy(col);
      pMat.color.copy(col);
      ringMat.color.copy(col);

      if (s === "speaking") {
        mouthBars.forEach((bar, i) => {
          bar.scale.y = 0.3 + Math.abs(Math.sin(t * 9 + i * 1.3)) * 2.5;
          bar.material.emissive.copy(col);
          bar.material.emissiveIntensity = 2.5 + Math.sin(t * 7 + i) * 1.5;
        });
        headGroup.rotation.x     = Math.sin(t * 2.2) * 0.04;
        headGroup.rotation.z     = Math.sin(t * 1.8) * 0.025;
        lEyeMat.emissiveIntensity = 3 + Math.sin(t * 4) * 1.5;
        rEyeMat.emissiveIntensity = 3 + Math.sin(t * 4 + 0.5) * 1.5;
        lHalo.material.opacity    = 0.15 + Math.sin(t * 4) * 0.07;
        rHalo.material.opacity    = 0.15 + Math.sin(t * 4 + 0.5) * 0.07;
        eyeLight.intensity        = 8 + Math.sin(t * 5) * 4;
        pMat.opacity              = 0.95;
        chestLEDMat.emissiveIntensity = 2.5 + Math.sin(t * 6) * 1.2;

      } else if (s === "listening") {
        lEye.position.x   = -0.3 + Math.sin(t * 1.6) * 0.04;
        rEye.position.x   =  0.3 + Math.sin(t * 1.6) * 0.04;
        lHalo.position.x  = lEye.position.x;
        rHalo.position.x  = rEye.position.x;
        lEyeMat.emissiveIntensity = 3 + Math.sin(t * 3) * 1.2;
        rEyeMat.emissiveIntensity = 3 + Math.sin(t * 3 + 1) * 1.2;
        lHalo.material.opacity    = 0.14 + Math.sin(t * 3) * 0.06;
        rHalo.material.opacity    = 0.14 + Math.sin(t * 3 + 1) * 0.06;
        headGroup.rotation.x      = Math.sin(t * 0.6) * 0.04;
        headGroup.rotation.z      = 0;
        mouthBars.forEach((bar, i) => {
          bar.scale.y = 0.4 + Math.sin(t * 2 + i * 0.6) * 0.3;
          bar.material.emissive.copy(col);
          bar.material.emissiveIntensity = 1.6;
        });
        eyeLight.intensity = 5 + Math.sin(t * 3) * 2;
        pMat.opacity = 0.75;

      } else if (s === "thinking") {
        headGroup.rotation.z      = Math.sin(t * 0.7) * 0.1;
        headGroup.rotation.x      = -0.07;
        lEyeMat.emissiveIntensity = 1.5 + Math.sin(t * 3.5) * 1;
        rEyeMat.emissiveIntensity = 1.5 + Math.sin(t * 3.5 + Math.PI) * 1;
        lHalo.material.opacity    = 0.08;
        rHalo.material.opacity    = 0.08;
        mouthBars.forEach((bar, i) => {
          bar.scale.y = 0.25 + Math.sin(t * 0.9 + i * 1.8) * 0.18;
          bar.material.emissive.copy(col);
          bar.material.emissiveIntensity = 1;
        });
        eyeLight.intensity = 3 + Math.sin(t * 2) * 1;
        pMat.opacity = 0.5;

      } else {
        lEye.position.x   = lerp(lEye.position.x, -0.3, 0.08);
        rEye.position.x   = lerp(rEye.position.x,  0.3, 0.08);
        lHalo.position.x  = lEye.position.x;
        rHalo.position.x  = rEye.position.x;
        headGroup.rotation.z = lerp(headGroup.rotation.z, Math.sin(t * 0.35) * 0.015, 0.05);
        headGroup.rotation.x = lerp(headGroup.rotation.x, 0, 0.05);
        lEyeMat.emissiveIntensity = 2.5 + Math.sin(t * 1.8) * 0.7;
        rEyeMat.emissiveIntensity = 2.5 + Math.sin(t * 1.8 + Math.PI) * 0.7;
        lHalo.material.opacity    = 0.1 + Math.sin(t * 1.8) * 0.04;
        rHalo.material.opacity    = 0.1 + Math.sin(t * 1.8 + Math.PI) * 0.04;
        mouthBars.forEach((bar, i) => {
          bar.scale.y = 0.45 + Math.sin(t * 1.6 + i * 0.9) * 0.2;
          bar.material.emissive.copy(col);
          bar.material.emissiveIntensity = 1;
        });
        eyeLight.intensity = 4 + Math.sin(t * 1.5) * 1;
        pMat.opacity = 0.6;
      }

      antTipMat.emissiveIntensity  = 2.5 + Math.sin(t * 2.5) * 1.2;
      antHalo.material.opacity     = 0.1 + Math.sin(t * 2.5) * 0.05;
      const scanProg               = (t * 0.22) % 1.0;
      scanRing.position.y          = -2.2 + scanProg * 4.0;
      ringMat.opacity              = Math.sin(scanProg * Math.PI) * 0.55;
      particles.rotation.y         = t * 0.04;

      renderer.render(scene, camera);
    }

    // ── ResizeObserver initialises size + starts loop ─
    // Doing it here instead of at mount-time avoids the
    // lazy-load race where clientHeight can still be 0.
    let started = false;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      if (!started) {
        started = true;
        animate();
      }
    });
    ro.observe(mount);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} style={{ width: "100%", height: "100%" }} />;
}

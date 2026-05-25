import { useEffect } from 'react';
import * as THREE from 'three';

function makePetalTexture(palette, glowColor) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const x = c.getContext('2d');
  x.clearRect(0, 0, size, size);
  x.save();
  x.translate(size / 2, size / 2);

  if (glowColor) {
    const halo = x.createRadialGradient(0, 0, size * 0.2, 0, 0, size * 0.5);
    halo.addColorStop(0, glowColor);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = halo;
    x.fillRect(-size / 2, -size / 2, size, size);
  }

  const grad = x.createRadialGradient(-size * 0.1, -size * 0.15, 2, 0, 0, size * 0.5);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.4, palette[1]);
  grad.addColorStop(0.8, palette[2]);
  grad.addColorStop(1, palette[3]);

  x.fillStyle = grad;
  x.beginPath();
  const s = size * 0.45;
  x.moveTo(0, -s);
  x.bezierCurveTo(s * 0.95, -s * 0.85, s * 0.85, s * 0.6, 0, s);
  x.bezierCurveTo(-s * 0.85, s * 0.6, -s * 0.95, -s * 0.85, 0, -s);
  x.closePath();
  x.fill();

  x.strokeStyle = palette[4];
  x.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    x.beginPath();
    x.moveTo(0, -s * 0.9);
    x.quadraticCurveTo((i - 2) * s * 0.15, 0, (i - 2) * s * 0.3, s * 0.85);
    x.stroke();
  }

  x.globalCompositeOperation = 'overlay';
  const hi = x.createRadialGradient(-size * 0.12, -size * 0.18, 1, -size * 0.12, -size * 0.18, size * 0.25);
  hi.addColorStop(0, 'rgba(255, 230, 230, 0.65)');
  hi.addColorStop(1, 'rgba(255, 230, 230, 0)');
  x.fillStyle = hi;
  x.beginPath();
  x.ellipse(-size * 0.12, -size * 0.18, size * 0.18, size * 0.28, -0.3, 0, Math.PI * 2);
  x.fill();

  x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createScene(canvas, count, sizeMult, depthLayer, whiteRatio, redTex, whiteTex) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 0, 40);

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const key = new THREE.DirectionalLight(0xffd0b0, 0.9);
  key.position.set(5, 8, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff4050, 0.5);
  rim.position.set(-6, -2, 5);
  scene.add(rim);

  const geom = new THREE.PlaneGeometry(1.2, 1.6);

  function makeMat(tex, emissiveColor) {
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: emissiveColor,
      emissiveMap: tex,
      emissiveIntensity: 1.4,
      transparent: true,
      alphaTest: 0.05,
      side: THREE.DoubleSide,
      roughness: 0.55,
      metalness: 0,
    });
  }
  const matRed = makeMat(redTex, new THREE.Color(0xff3040));
  matRed.emissiveIntensity = 1.4;
  const matWhite = makeMat(whiteTex, new THREE.Color(0xffffff));
  matWhite.emissiveIntensity = 0.0;

  const redCount = Math.floor(count * (1 - whiteRatio));
  const whiteCount = count - redCount;

  const meshRed = new THREE.InstancedMesh(geom, matRed, redCount);
  const meshWhite = new THREE.InstancedMesh(geom, matWhite, whiteCount);
  meshRed.frustumCulled = false;
  meshWhite.frustumCulled = false;
  scene.add(meshRed);
  scene.add(meshWhite);

  const dummy = new THREE.Object3D();
  const data = [];
  const spawnZ = depthLayer === 'front' ? 5 : -8;

  function makeData(initial, isWhite) {
    let x, y;
    if (initial) {
      x = (Math.random() - 0.5) * 50;
      if (isWhite) {
        y = Math.random() * 22;
      } else {
        y = -22 + Math.random() * 27;
      }
    } else if (isWhite) {
      x = -25 + Math.random() * 15;
      y = -5 + Math.random() * 20;
    } else if (Math.random() < 0.7) {
      x = -25 + Math.random() * 35;
      y = -22 - Math.random() * 3;
    } else {
      x = -25 + Math.random() * 5;
      y = -22 + Math.random() * 20;
    }

    const speed = Math.random() * 0.015 + 0.012;
    const angle = Math.PI * 0.18 + (Math.random() - 0.5) * 0.25;

    return {
      x, y,
      z: spawnZ + (Math.random() - 0.5) * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: (Math.random() - 0.5) * 0.008,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      vrx: (Math.random() - 0.5) * 0.015,
      vry: (Math.random() - 0.5) * 0.015,
      vrz: (Math.random() - 0.5) * 0.008,
      scale: (Math.random() * 0.7 + 0.5) * sizeMult,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.008 + 0.003,
    };
  }

  for (let i = 0; i < count; i++) {
    const isWhite = i >= redCount;
    const d = makeData(true, isWhite);
    d.isWhite = isWhite;
    data.push(d);
  }

  function respawn(d) {
    Object.assign(d, makeData(false, d.isWhite));
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function update() {
    let ri = 0, wi = 0;
    for (let i = 0; i < count; i++) {
      const d = data[i];
      d.sway += d.swaySpeed;
      d.x += d.vx + Math.sin(d.sway) * 0.015;
      d.y += d.vy + Math.cos(d.sway * 0.7) * 0.008;
      d.z += d.vz;
      d.rx += d.vrx;
      d.ry += d.vry;
      d.rz += d.vrz;

      if (d.x > 26 || d.y > 22) respawn(d);

      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(d.rx, d.ry, d.rz);
      dummy.scale.setScalar(d.scale);
      dummy.updateMatrix();

      if (i < redCount) {
        meshRed.setMatrixAt(ri++, dummy.matrix);
      } else {
        meshWhite.setMatrixAt(wi++, dummy.matrix);
      }
    }
    meshRed.instanceMatrix.needsUpdate = true;
    meshWhite.instanceMatrix.needsUpdate = true;
  }

  function render() { renderer.render(scene, camera); }

  function dispose() {
    window.removeEventListener('resize', resize);
    geom.dispose();
    matRed.dispose();
    matWhite.dispose();
    renderer.dispose();
  }

  return { update, render, dispose };
}

export function usePetals(backRef, frontRef) {
  useEffect(() => {
    if (!backRef.current || !frontRef.current) return;

    const redTex = makePetalTexture(
      ['#ff6b7a', '#d92235', '#8a0d18', '#3a0408', 'rgba(60,5,10,0.35)'],
      'rgba(255, 40, 60, 0.45)'
    );
    const whiteTex = makePetalTexture(
      ['#ffffff', '#fff0f2', '#f0d8dc', '#c8a8ae', 'rgba(120,80,90,0.25)'],
      null
    );

    const back = createScene(backRef.current, 120, 1.4, 'back', 0.35, redTex, whiteTex);
    const front = createScene(frontRef.current, 180, 1.0, 'front', 0.30, redTex, whiteTex);

    let raf;
    function loop() {
      back.update(); back.render();
      front.update(); front.render();
      raf = requestAnimationFrame(loop);
    }
    loop();

    return () => {
      cancelAnimationFrame(raf);
      back.dispose();
      front.dispose();
      redTex.dispose();
      whiteTex.dispose();
    };
  }, [backRef, frontRef]);
}

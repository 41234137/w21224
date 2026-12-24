import * as THREE from 'three';

export function initTeaBackground() {
  const canvas = document.querySelector('#bg-canvas');
  if (!canvas) return;

  const isMobile = window.innerWidth < 768;
  const BUBBLE_COUNT = isMobile ? 28 : 52;
  const LEAF_COUNT = isMobile ? 18 : 34;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.z = 16;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isMobile
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // 柔和日系燈光
  const ambient = new THREE.AmbientLight('#fffaf2', 1.3);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight('#fff0d8', 0.9);
  keyLight.position.set(8, 12, 10);
  scene.add(keyLight);

  const particles = [];

  // 奶泡球（半透明奶油白球體）
  const bubbleGeo = new THREE.SphereGeometry(1, 16, 16);
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.25,
    metalness: 0.02,
    transparent: true,
    opacity: 0.52
  });

  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    const radius = 0.14 + Math.random() * 0.34;
    mesh.scale.setScalar(radius);
    mesh.position.set(
      (Math.random() - 0.5) * 26,
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 10 - 2
    );
    scene.add(mesh);
    particles.push({
      mesh,
      baseX: mesh.position.x,
      vx: 0,
      vy: 0.25 + Math.random() * 0.35,
      rotSpeed: 0,
      phase: Math.random() * Math.PI * 2,
      sway: 0.18 + Math.random() * 0.22
    });
  }

  // 茶葉片（扁平橢圓葉片）
  const leafGeo = new THREE.SphereGeometry(0.45, 10, 8);
  leafGeo.scale(1.6, 0.22, 0.65);
  const leafColors = ['#8c6d53', '#6e5642', '#9d8a6f', '#7d7256'];

  for (let i = 0; i < LEAF_COUNT; i++) {
    const leafMat = new THREE.MeshStandardMaterial({
      color: leafColors[i % leafColors.length],
      roughness: 0.72,
      transparent: true,
      opacity: 0.55
    });
    const mesh = new THREE.Mesh(leafGeo, leafMat);
    const s = 0.45 + Math.random() * 0.55;
    mesh.scale.setScalar(s);
    mesh.position.set(
      (Math.random() - 0.5) * 28,
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 10 - 1
    );
    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    scene.add(mesh);
    particles.push({
      mesh,
      baseX: mesh.position.x,
      vx: 0,
      vy: 0.16 + Math.random() * 0.26,
      rotSpeed: (Math.random() - 0.5) * 0.8,
      phase: Math.random() * Math.PI * 2,
      sway: 0.3 + Math.random() * 0.35
    });
  }

  // 滑鼠／手指互動座標
  const pointer = new THREE.Vector2(999, 999);
  const pointerWorld = new THREE.Vector3(999, 999, 0);
  let pointerActive = false;
  let scrollRatio = 0;

  function updatePointer(clientX, clientY) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    pointerWorld.set(pointer.x * 13, pointer.y * 8.5, 0);
    pointerActive = true;
  }

  window.addEventListener('pointermove', (e) => {
    updatePointer(e.clientX, e.clientY);
  });

  window.addEventListener('pointerdown', (e) => {
    updatePointer(e.clientX, e.clientY);
  });

  window.addEventListener('pointerleave', () => {
    pointerActive = false;
  });

  window.addEventListener(
    'scroll',
    () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRatio = window.scrollY / maxScroll;
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 主動畫迴圈
  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now * 0.001;

    // 鏡頭隨捲動微微下移
    camera.position.y += (-scrollRatio * 1.6 - camera.position.y) * Math.min(1, dt * 3);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const pos = p.mesh.position;

      // 自然向上漂浮 + 左右微擺
      pos.y += p.vy * dt;
      pos.x += Math.sin(t * 0.8 + p.phase) * p.sway * dt + p.vx * dt;

      // 滑鼠／手指經過時，附近茶葉與奶泡輕輕散開
      if (pointerActive) {
        const dx = pos.x - pointerWorld.x;
        const dy = pos.y - pointerWorld.y;
        const distSq = dx * dx + dy * dy;
        const radius = 3.8;
        if (distSq < radius * radius && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / radius) * 5.2;
          p.vx += (dx / dist) * force * dt;
          pos.y += (dy / dist) * force * dt;
        }
      }

      // 阻尼回穩
      p.vx *= 0.94;

      if (p.rotSpeed !== 0) {
        p.mesh.rotation.x += p.rotSpeed * dt * 0.6;
        p.mesh.rotation.y += p.rotSpeed * dt;
      }

      // 超出上方後從下方重新飄入
      if (pos.y > 10.5) {
        pos.y = -10.5;
        pos.x = p.baseX;
        p.vx = 0;
      }
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

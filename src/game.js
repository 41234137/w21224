import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function initRacingGame(container) {
  if (!container) return;

  const canvasWrap = container.querySelector('#game-canvas-wrap');
  const startBtn = container.querySelector('#game-start-btn');
  const restartBtn = container.querySelector('#game-restart-btn');
  const leftBtn = container.querySelector('#game-left-btn');
  const rightBtn = container.querySelector('#game-right-btn');
  const timeEl = container.querySelector('#game-time');
  const scoreEl = container.querySelector('#game-score');
  const overlayEl = container.querySelector('#game-overlay');
  const rewardBox = container.querySelector('#game-reward');
  const rewardBadge = container.querySelector('#reward-badge');
  const rewardTitle = container.querySelector('#reward-title');
  const rewardDetail = container.querySelector('#reward-detail');
  const couponSection = container.querySelector('#coupon-section');
  const copyBtn = container.querySelector('#copy-coupon-btn');
  const copyStatus = container.querySelector('#copy-status');

  const GAME_DURATION = 20; // 20 秒
  const TARGET_SCORE = 100; // 達標分數
  const LANE_X = [-2.4, 0, 2.4];

  // 簡易音效（Web Audio API，不需額外音檔）
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.12, type = 'sine', volume = 0.14, delay = 0) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  const sfx = {
    move: () => playTone(320, 0.05, 'triangle', 0.06),
    pickup: () => {
      playTone(660, 0.09, 'sine', 0.12);
      playTone(880, 0.14, 'sine', 0.12, 0.06);
    },
    hit: () => {
      playTone(150, 0.18, 'sawtooth', 0.12);
      playTone(110, 0.2, 'sawtooth', 0.1, 0.08);
    },
    win: () => {
      playTone(523.25, 0.12, 'triangle', 0.14, 0);
      playTone(659.25, 0.12, 'triangle', 0.14, 0.1);
      playTone(783.99, 0.25, 'triangle', 0.15, 0.2);
    },
    lose: () => {
      playTone(300, 0.16, 'sine', 0.12, 0);
      playTone(220, 0.25, 'sine', 0.12, 0.12);
    }
  };

  // 建立 Three.js 場景
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eae6e0');
  scene.fog = new THREE.Fog('#eae6e0', 18, 52);

  const camera = new THREE.PerspectiveCamera(
    55,
    canvasWrap.clientWidth / (canvasWrap.clientHeight || 360),
    0.1,
    100
  );
  camera.position.set(0, 5.2, 8.6);
  camera.lookAt(0, 0.8, -4);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvasWrap.clientWidth, canvasWrap.clientHeight || 360);
  renderer.shadowMap.enabled = true;
  canvasWrap.appendChild(renderer.domElement);

  // 燈光（溫暖日系柔光）
  const ambient = new THREE.AmbientLight('#fff8ee', 1.15);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight('#fff2dd', 1.2);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  scene.add(sun);

  // 賽道
  const roadGeo = new THREE.PlaneGeometry(8.4, 90);
  const roadMat = new THREE.MeshStandardMaterial({ color: '#d7cfc4', roughness: 0.9 });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -24;
  road.receiveShadow = true;
  scene.add(road);

  // 賽道邊線
  const edgeGeo = new THREE.BoxGeometry(0.28, 0.12, 90);
  const edgeMat = new THREE.MeshStandardMaterial({ color: '#3b3028', roughness: 0.7 });
  for (const x of [-4.2, 4.2]) {
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    edge.position.set(x, 0.06, -24);
    scene.add(edge);
  }

  // 流動虛線
  const dashes = [];
  const dashGeo = new THREE.BoxGeometry(0.12, 0.04, 2.2);
  const dashMat = new THREE.MeshStandardMaterial({ color: '#faf7f2', roughness: 0.8 });
  for (let i = 0; i < 10; i++) {
    for (const x of [-1.2, 1.2]) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.position.set(x, 0.03, -i * 6 + 6);
      scene.add(d);
      dashes.push(d);
    }
  }

  // 玩家賽車（優先載入 Blender 匯出的 /models/racer.glb）
  const player = new THREE.Group();
  scene.add(player);

  function addFallbackCar() {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.42, 1.9),
      new THREE.MeshStandardMaterial({ color: '#faf7f2', roughness: 0.4 })
    );
    body.position.y = 0.45;
    player.add(body);
    const cat = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 16),
      new THREE.MeshStandardMaterial({ color: '#d1a173', roughness: 0.6 })
    );
    cat.position.set(0, 1.0, 0);
    player.add(cat);
  }

  const loader = new GLTFLoader();
  loader.load(
    `${import.meta.env.BASE_URL}models/racer.glb`,
    (gltf) => {
      const model = gltf.scene;
      model.scale.set(0.95, 0.95, 0.95);
      model.traverse((node) => {
        if (node.isMesh) {
          node.castShadow = true;
          node.receiveShadow = true;
        }
      });
      player.add(model);
    },
    undefined,
    () => {
      addFallbackCar();
    }
  );

  // 障礙物與茶杯道具
  const items = [];
  const obstacleGeo = new THREE.BoxGeometry(1.25, 0.95, 1.25);
  const obstacleMat = new THREE.MeshStandardMaterial({ color: '#5c493a', roughness: 0.75 });
  const teaGeo = new THREE.CylinderGeometry(0.32, 0.25, 0.65, 14);
  const teaMat = new THREE.MeshStandardMaterial({ color: '#b58d63', roughness: 0.35 });

  function clearItems() {
    items.forEach((item) => scene.remove(item.mesh));
    items.length = 0;
  }

  function spawnItem(lane, isBonus) {
    const mesh = new THREE.Mesh(isBonus ? teaGeo : obstacleGeo, isBonus ? teaMat : obstacleMat);
    mesh.position.set(LANE_X[lane], isBonus ? 0.5 : 0.48, -42);
    scene.add(mesh);
    items.push({ mesh, lane, isBonus, hit: false });
  }

  function spawnWave(elapsed) {
    // 隨著時間推進，障礙物比例變高，偶爾一次出現兩個障礙物逼玩家換道
    const twoObstacles = elapsed > 6 && Math.random() < 0.45;
    if (twoObstacles) {
      const safeLane = Math.floor(Math.random() * 3);
      for (let lane = 0; lane < 3; lane++) {
        if (lane === safeLane) {
          if (Math.random() < 0.6) spawnItem(lane, true);
        } else {
          spawnItem(lane, false);
        }
      }
      return;
    }

    const lane = Math.floor(Math.random() * 3);
    const isBonus = Math.random() < 0.38;
    spawnItem(lane, isBonus);
  }

  // 遊戲狀態
  let currentLane = 1;
  let running = false;
  let finished = false;
  let timeLeft = GAME_DURATION;
  let elapsed = 0;
  let score = 0;
  let spawnTimer = 0;
  let lastTime = performance.now();

  function updateHUD() {
    if (timeEl) {
      timeEl.textContent = `${Math.max(0, timeLeft).toFixed(1)} s`;
    }
    if (scoreEl) {
      scoreEl.textContent = `${score} / ${TARGET_SCORE}`;
    }
  }

  function startGame() {
    getAudioCtx();
    clearItems();
    currentLane = 1;
    player.position.x = LANE_X[1];
    timeLeft = GAME_DURATION;
    elapsed = 0;
    score = 0;
    spawnTimer = 0;
    running = true;
    finished = false;
    overlayEl.classList.add('is-hidden');
    rewardBox.classList.add('is-hidden');
    if (copyStatus) copyStatus.textContent = '';
    updateHUD();
  }

  function finishGame() {
    running = false;
    finished = true;
    timeLeft = 0;
    updateHUD();

    const diff = TARGET_SCORE - score;
    if (score >= TARGET_SCORE) {
      sfx.win();
      rewardBadge.textContent = '挑戰成功！';
      rewardTitle.textContent = `你的分數：${score} 分（已達標 ${TARGET_SCORE} 分）`;
      rewardDetail.textContent = '恭喜獲得現折 10 元折扣碼，結帳時出示即可使用：';
      couponSection.classList.remove('is-hidden');
      restartBtn.textContent = '再玩一次';
    } else {
      sfx.lose();
      rewardBadge.textContent = '時間到！';
      rewardTitle.textContent = `你的分數：${score} 分`;
      rewardDetail.textContent = `離達標（${TARGET_SCORE} 分）還差 ${diff} 分，再試一次拿折扣碼！`;
      couponSection.classList.add('is-hidden');
      restartBtn.textContent = '再挑戰一次';
    }

    rewardBox.classList.remove('is-hidden');
  }

  function moveLeft() {
    if (!running) return;
    const next = Math.max(0, currentLane - 1);
    if (next !== currentLane) {
      currentLane = next;
      sfx.move();
    }
  }

  function moveRight() {
    if (!running) return;
    const next = Math.min(2, currentLane + 1);
    if (next !== currentLane) {
      currentLane = next;
      sfx.move();
    }
  }

  // 鍵盤與按鈕控制
  window.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
  });

  leftBtn?.addEventListener('click', moveLeft);
  rightBtn?.addEventListener('click', moveRight);
  startBtn?.addEventListener('click', startGame);
  restartBtn?.addEventListener('click', startGame);

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('SHIZUKA10');
      if (copyStatus) copyStatus.textContent = '已複製折扣碼 SHIZUKA10！';
    } catch {
      if (copyStatus) copyStatus.textContent = '請手動複製：SHIZUKA10';
    }
  });

  // 響應式縮放
  function handleResize() {
    const w = canvasWrap.clientWidth;
    const h = canvasWrap.clientHeight || 360;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', handleResize);

  // 主動畫迴圈
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // 平滑移動賽車到目標車道
    const targetX = LANE_X[currentLane];
    player.position.x += (targetX - player.position.x) * Math.min(1, dt * 14);
    player.rotation.z = (player.position.x - targetX) * 0.09;

    // 20 秒內速度由 22 逐漸加速至 34
    const speed = running ? 22 + (elapsed / GAME_DURATION) * 12 : 4;
    dashes.forEach((d) => {
      d.position.z += speed * dt;
      if (d.position.z > 8) d.position.z -= 60;
    });

    if (running) {
      elapsed += dt;
      timeLeft = GAME_DURATION - elapsed;
      spawnTimer += dt;

      // 生成頻率由 0.58s 逐漸加快到 0.36s
      const spawnInterval = Math.max(0.36, 0.58 - (elapsed / GAME_DURATION) * 0.22);
      if (spawnTimer >= spawnInterval) {
        spawnTimer = 0;
        spawnWave(elapsed);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        item.mesh.position.z += speed * dt;
        if (item.isBonus) item.mesh.rotation.y += dt * 2.5;

        // 碰撞偵測
        const dz = Math.abs(item.mesh.position.z - player.position.z);
        const dx = Math.abs(item.mesh.position.x - player.position.x);
        if (!item.hit && dz < 1.2 && dx < 0.95) {
          item.hit = true;
          scene.remove(item.mesh);
          items.splice(i, 1);
          if (item.isBonus) {
            score += 10;
            sfx.pickup();
          } else {
            score = Math.max(0, score - 10);
            sfx.hit();
          }
          continue;
        }

        if (item.mesh.position.z > 10) {
          scene.remove(item.mesh);
          items.splice(i, 1);
        }
      }

      updateHUD();

      if (timeLeft <= 0 && !finished) {
        finishGame();
      }
    }

    renderer.render(scene, camera);
  }

  updateHUD();
  requestAnimationFrame(animate);
}

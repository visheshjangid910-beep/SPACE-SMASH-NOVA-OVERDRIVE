(function () {
  const { sound } = window.SS3D;
  const { getGlowTexture, getNebulaTexture } = window.SS3D.textures;
  const { ROCKET_SKINS, POWERUP_TYPES, getSectorConfig } = window.SS3D.skins;
  const { buildRocket, createAsteroid, createGem, createPlanet, createPowerUp } = window.SS3D.entities;

  // ---------- PERSISTENT STATE ----------
  let credits = Number(localStorage.getItem('ss3d_credits') ?? 1250);
  let high = Number(localStorage.getItem('ss3d_high') ?? 0);
  let maxLevel = Number(localStorage.getItem('ss3d_maxlvl') ?? 1);
  let xp = Number(localStorage.getItem('ss3d_xp') ?? 0);
  let unlockedSkins = JSON.parse(localStorage.getItem('ss3d_skins') || '["nova"]');
  let selectedSkin = localStorage.getItem('ss3d_skin') || 'nova';
  if (!unlockedSkins.includes('nova')) unlockedSkins.push('nova');

  function saveProgress() {
    localStorage.setItem('ss3d_credits', String(credits));
    localStorage.setItem('ss3d_high', String(high));
    localStorage.setItem('ss3d_maxlvl', String(maxLevel));
    localStorage.setItem('ss3d_xp', String(xp));
    localStorage.setItem('ss3d_skins', JSON.stringify(unlockedSkins));
    localStorage.setItem('ss3d_skin', selectedSkin);
  }

  // ---------- THREE.JS SCENE SETUP ----------
  const sceneRoot = document.getElementById('scene');
  const scene = new THREE.Scene();
  const targetFogColor = new THREE.Color(0x040b18);
  scene.fog = new THREE.FogExp2(0x040b18, 0.0055);

  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1400);
  camera.position.set(0, 2.4, 12.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } else if (THREE.sRGBEncoding) {
    renderer.outputEncoding = THREE.sRGBEncoding;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  sceneRoot.appendChild(renderer.domElement);

  // Lighting
  scene.add(new THREE.HemisphereLight(0x9ecaff, 0x161d2e, 0.9));
  const sunLight = new THREE.DirectionalLight(0xfff1dd, 2.8);
  sunLight.position.set(-14, 18, 16);
  scene.add(sunLight);

  const rimLight = new THREE.PointLight(0x228dff, 34, 120);
  rimLight.position.set(12, 4, -14);
  scene.add(rimLight);

  // ---------- INFINITE SPACE ----------
  function createStreamingStars(count, spreadX, spreadY, zMin, zMax, size) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0xd8f0ff),
      new THREE.Color(0x9bd7ff),
      new THREE.Color(0xffffff),
      new THREE.Color(0xffe4b8),
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spreadX;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      positions[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);

      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData = { count, spreadX, spreadY, zMin, zMax };
    scene.add(pts);
    return pts;
  }

  const farStars = createStreamingStars(2200, 460, 320, -480, 30, 0.7);
  const nearStars = createStreamingStars(1100, 140, 95, -240, 28, 0.5);

  const dustCount = 160;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 42;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 24;
    dustPos[i * 3 + 2] = -95 + Math.random() * 115;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const speedDust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0x9beeff,
      map: getGlowTexture(),
      size: 0.36,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(speedDust);

  const nebulaPalettes = [
    ['rgba(38,145,235,0.36)', 'rgba(110,45,195,0.22)'],
    ['rgba(225,58,110,0.34)', 'rgba(95,28,150,0.2)'],
    ['rgba(240,165,48,0.32)', 'rgba(170,62,40,0.2)'],
    ['rgba(35,210,145,0.34)', 'rgba(25,95,180,0.2)'],
  ];

  const nebulae = [];
  for (let i = 0; i < 5; i++) {
    const pal = nebulaPalettes[i % nebulaPalettes.length];
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 110),
      new THREE.MeshBasicMaterial({
        map: getNebulaTexture(pal[0], pal[1]),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    plane.position.set(
      (Math.random() - 0.5) * 140,
      (Math.random() - 0.5) * 70,
      -110 - i * 85
    );
    plane.rotation.z = Math.random() * Math.PI;
    scene.add(plane);
    nebulae.push(plane);
  }

  const planets = [];
  for (let i = 0; i < 3; i++) {
    const p = createPlanet(i, i !== 1, 11 + i * 3);
    p.position.set(
      (i % 2 === 0 ? 1 : -1) * (32 + Math.random() * 24),
      (Math.random() - 0.5) * 24,
      -140 - i * 165
    );
    scene.add(p);
    planets.push(p);
  }

  // ---------- ROCKET ----------
  let rocket = buildRocket(selectedSkin);
  rocket.position.set(0, 0, 5.2);
  scene.add(rocket);

  function equipSkin(skinId, withFlash = false) {
    selectedSkin = skinId;
    saveProgress();
    const prevPos = rocket.position.clone();
    const prevRot = rocket.rotation.clone();
    scene.remove(rocket);
    rocket = buildRocket(skinId);
    rocket.position.copy(prevPos);
    rocket.rotation.copy(prevRot);
    scene.add(rocket);
    if (withFlash) {
      burst(rocket.position, 0x78f4ff, 26, 0.25);
    }
    updateLobbyStats();
  }

  // ---------- GAMEPLAY STATE ----------
  const asteroids = [];
  const shots = [];
  const particles = [];
  const shockwaves = [];
  const powerups = [];
  const gems = [];

  let playing = false;
  let paused = false;
  let mode = 'CAMPAIGN';
  let score = 0;
  let level = 1;
  let levelKills = 0;
  let hull = 100;
  let distanceLY = 0;
  let combo = 1;
  let comboTimer = 0;

  let lastShot = 0;
  let spawnClock = 0;
  let powerupClock = 0;
  let elapsed = 0;
  let shakeAmount = 0;
  let shakeEnabled = true;

  const activeBuffs = {
    double: 0,
    triple: 0,
    infinity: 0,
    shield: 0,
    rapid: 0,
  };

  const keys = {};
  const virtualInput = {
    leftBtn: false,
    rightBtn: false,
    boostBtn: false,
    fireBtn: false,
    joyX: 0,
    joyY: 0,
  };
  let mouseDown = false;
  let pointer = { x: 0, y: 0 };
  let useMouseAim = false;

  // ---------- VFX HELPERS ----------
  function burst(point, color = 0x62dfff, count = 20, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const isChunk = i % 3 === 0;
      const geo = isChunk
        ? new THREE.DodecahedronGeometry(0.06 + Math.random() * 0.1, 0)
        : new THREE.SphereGeometry(0.04 + Math.random() * 0.06, 6, 6);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(point);
      m.userData = {
        v: new THREE.Vector3(
          (Math.random() - 0.5) * 0.44 * speedScale,
          (Math.random() - 0.5) * 0.44 * speedScale,
          (Math.random() - 0.5) * 0.44 * speedScale
        ),
        spin: new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.2, 0),
        life: 28 + Math.random() * 24,
        maxLife: 52,
      };
      scene.add(m);
      particles.push(m);
    }
  }

  function spawnShockwave(point, color = 0xff9d47, maxRadius = 6) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.65, 36),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.position.copy(point);
    ring.userData = { age: 0, duration: 24, maxRadius };
    scene.add(ring);
    shockwaves.push(ring);
  }

  // ---------- UI HELPERS ----------
  let bannerTimer = null;
  function showBanner(title, sub = 'ALERT', duration = 2300) {
    const el = document.getElementById('bannerAlert');
    document.getElementById('bannerTitle').textContent = title;
    document.getElementById('bannerSub').textContent = sub;
    el.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.classList.add('hidden'), duration);
  }

  function setToast(t) {
    const el = document.getElementById('toast');
    el.textContent = t;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function updateLobbyStats() {
    document.getElementById('credits').textContent = credits.toLocaleString();
    document.getElementById('level').textContent = String(maxLevel).padStart(2, '0');
    const activeSkinObj = ROCKET_SKINS.find((s) => s.id === selectedSkin) || ROCKET_SKINS[0];
    document.getElementById('activeSkinLabel').textContent = activeSkinObj.name;
    document.getElementById('lobbyHigh').textContent = high.toLocaleString();
    document.getElementById('lobbySkinsCount').textContent = `${unlockedSkins.length} / ${ROCKET_SKINS.length}`;
    document.getElementById('skinProgressText').textContent = `LVL ${maxLevel} / ${ROCKET_SKINS.length}`;
    document.getElementById('skinProgressBar').style.width = `${Math.min(100, (unlockedSkins.length / ROCKET_SKINS.length) * 100)}%`;
    const sec = getSectorConfig(maxLevel);
    document.getElementById('lobbySectorName').textContent = `${String(sec.level).padStart(2, '0')} · ${sec.name}`;
  }

  function updateGameHUD() {
    const sec = getSectorConfig(level);
    document.getElementById('sectorLabel').textContent =
      mode === 'ENDLESS'
        ? `∞ SPACE · LVL ${String(level).padStart(2, '0')}`
        : `SECTOR ${String(level).padStart(2, '0')} · ${sec.name.split(' ')[0]}`;
    document.getElementById('wave').textContent = `LVL ${String(level).padStart(2, '0')}`;
    document.getElementById('levelBar').style.width = `${Math.min(100, (levelKills / sec.target) * 100)}%`;
    document.getElementById('score').textContent = String(score).padStart(6, '0');
    document.getElementById('distance').textContent = `${distanceLY.toFixed(1)} LY`;

    const clampedHull = Math.max(0, Math.round(hull));
    document.getElementById('hull').textContent = activeBuffs.shield > 0 ? `${clampedHull}% 🛡` : `${clampedHull}%`;
    const bar = document.getElementById('shieldBar');
    bar.style.width = `${clampedHull}%`;
    bar.style.background =
      activeBuffs.shield > 0
        ? 'linear-gradient(90deg, #45ff98, #9cffd0)'
        : clampedHull < 35
        ? 'linear-gradient(90deg, #ff4b4b, #ff8f54)'
        : 'linear-gradient(90deg, #3aff9c, #59e8ff)';

    const comboEl = document.getElementById('comboBadge');
    if (combo > 1) {
      comboEl.textContent = `x${combo}`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }

    const wLabel = document.getElementById('weaponLabel');
    const fireBtn = document.getElementById('fireBtn');
    if (activeBuffs.infinity > 0) {
      wLabel.textContent = '∞ INFINITY OVERDRIVE';
      wLabel.style.color = '#ffd24d';
      fireBtn.classList.add('infinity-mode');
    } else if (activeBuffs.triple > 0) {
      wLabel.textContent = '⚡ TRIPLE PLASMA SPREAD';
      wLabel.style.color = '#62f5ff';
      fireBtn.classList.remove('infinity-mode');
    } else if (activeBuffs.double > 0) {
      wLabel.textContent = '⚡ DOUBLE PLASMA FIRE';
      wLabel.style.color = '#62f5ff';
      fireBtn.classList.remove('infinity-mode');
    } else {
      wLabel.textContent = 'PLASMA CANNON';
      wLabel.style.color = '#5ce8ff';
      fireBtn.classList.remove('infinity-mode');
    }

    const pBar = document.getElementById('powerupBar');
    const entries = [
      ['infinity', '∞ DMG', 9, '#ffc83d'],
      ['double', activeBuffs.triple > 0 ? '3X FIRE' : '2X FIRE', 11, '#29e7ff'],
      ['shield', 'SHIELD+', 10, '#45ff98'],
      ['rapid', 'RAPID+', 10, '#d06bff'],
    ];
    let html = '';
    for (const [key, label, maxDur, col] of entries) {
      const val = key === 'double' ? Math.max(activeBuffs.double, activeBuffs.triple) : activeBuffs[key];
      if (val > 0) {
        const pct = Math.min(100, (val / maxDur) * 100);
        html += `<div class="powerup-pill" style="border-color:${col};color:${col}">${label} ${val.toFixed(1)}s<i><span style="width:${pct}%;background:${col}"></span></i></div>`;
      }
    }
    pBar.innerHTML = html;
  }

  // ---------- GAME FLOW ----------
  function clearEntities() {
    for (const list of [asteroids, shots, particles, shockwaves, powerups, gems]) {
      while (list.length) {
        const obj = list.pop();
        scene.remove(obj);
      }
    }
  }

  function applySectorAtmosphere(lvl) {
    const sec = getSectorConfig(lvl);
    targetFogColor.setHex(sec.fogColor);
    rimLight.color.setHex(sec.rimColor);
  }

  function startGame(selectedMode = 'CAMPAIGN') {
    sound.init();
    mode = selectedMode;
    score = 0;
    level = 1;
    levelKills = 0;
    hull = 100;
    distanceLY = 0;
    combo = 1;
    comboTimer = 0;
    elapsed = 0;
    spawnClock = 0;
    powerupClock = 0;
    for (const k of Object.keys(activeBuffs)) activeBuffs[k] = 0;

    clearEntities();
    applySectorAtmosphere(1);

    playing = true;
    paused = false;

    document.getElementById('lobby').classList.add('hidden');
    document.getElementById('subpanel').classList.add('hidden');
    document.getElementById('overlay').classList.add('hidden');
    document.getElementById('gameHUD').classList.remove('hidden');

    rocket.position.set(0, 0, 5.2);
    rocket.rotation.set(0, 0, 0);
    rocket.userData.shieldGroup.visible = false;

    for (let i = 0; i < 4; i++) {
      spawnAsteroid(-42 - i * 16);
    }

    updateGameHUD();
    showBanner('SECTOR 01 · SAPPHIRE FRONTIER', mode === 'ENDLESS' ? 'INFINITE SPACE DEPLOYED' : 'MISSION START');
  }

  function endGame() {
    playing = false;
    const earned = Math.floor(score / 8);
    credits += earned;
    high = Math.max(high, score);
    saveProgress();
    updateLobbyStats();

    document.getElementById('overlayTitle').textContent = 'SHIP DESTROYED';
    document.getElementById('overlayText').textContent = `Score: ${score.toLocaleString()} · Reached Level ${level} · Distance: ${distanceLY.toFixed(1)} LY · +${earned} Credits`;
    document.getElementById('resumeBtn').classList.add('hidden');
    document.getElementById('overlay').classList.remove('hidden');
  }

  function advanceLevel() {
    level++;
    levelKills = 0;
    const sec = getSectorConfig(level);
    applySectorAtmosphere(level);
    sound.levelUp();

    hull = Math.min(100, hull + 20);
    if (level > maxLevel) maxLevel = level;

    const newlyUnlocked = ROCKET_SKINS.find((s) => s.unlockLevel === level && !unlockedSkins.includes(s.id));
    if (newlyUnlocked) {
      unlockedSkins.push(newlyUnlocked.id);
      equipSkin(newlyUnlocked.id, true);
      showBanner(`SKIN UNLOCKED: ${newlyUnlocked.name}!`, `LEVEL ${String(level).padStart(2, '0')} · ${sec.name}`, 3200);
      setToast(`🚀 NEW ROCKET SKIN EQUIPPED: ${newlyUnlocked.name}`);
    } else {
      showBanner(`LEVEL ${String(level).padStart(2, '0')} · ${sec.name}`, 'SECTOR UPGRADED', 2500);
    }

    saveProgress();
    updateLobbyStats();

    if (sec.boss) {
      setTimeout(() => {
        if (!playing) return;
        const boss = createAsteroid(3.5, -82, 'magma', sec.speedMult * 0.72);
        boss.position.set(0, 1.2, -82);
        scene.add(boss);
        asteroids.push(boss);
        showBanner('WARNING: MAGMA DREADNOUGHT', 'BOSS ASTEROID INBOUND', 2500);
      }, 1600);
    }
  }

  function spawnAsteroid(z = -84) {
    const sec = getSectorConfig(level);
    const r = Math.random();
    let variant = 'rock';
    if (r > 0.88 && level >= 2) variant = 'magma';
    else if (r > 0.68) variant = 'iron';
    else if (r > 0.5) variant = 'ice';

    const size = 0.75 + Math.random() * (1.55 + Math.min(0.8, level * 0.1));
    const a = createAsteroid(size, z, variant, sec.speedMult);
    scene.add(a);
    asteroids.push(a);
    return a;
  }

  function spawnPowerUp(pos = null) {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const p = pos
      ? pos.clone()
      : new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 8, -74);
    const pu = createPowerUp(type, p);
    scene.add(pu);
    powerups.push(pu);
  }

  function collectPowerUp(pu) {
    const type = pu.userData.type;
    sound.powerup();
    burst(pu.position, type.color, 26, 1.2);

    if (type.id === 'double') {
      if (activeBuffs.double > 0) {
        activeBuffs.triple = 10;
        activeBuffs.double = 10;
        showBanner('TRIPLE PLASMA SPREAD!', 'STACKED 2X CORE', 1800);
      } else {
        activeBuffs.double = type.duration;
        showBanner('DOUBLE FIRE ACTIVE!', '2X PLASMA CANNONS', 1800);
      }
    } else if (type.id === 'infinity') {
      activeBuffs.infinity = type.duration;
      showBanner('INFINITY DAMAGE!', '1-HIT OBLITERATION ACTIVE', 1900);
    } else if (type.id === 'shield') {
      hull = Math.min(100, hull + 35);
      activeBuffs.shield = type.duration;
      rocket.userData.shieldGroup.visible = true;
      showBanner('PLASMA SHIELD +35%!', 'INVINCIBLE BARRIER', 1800);
    } else if (type.id === 'rapid') {
      activeBuffs.rapid = type.duration;
      showBanner('HYPER RAPID + MAGNET!', 'TRACTOR BEAM ONLINE', 1800);
    } else if (type.id === 'nova') {
      sound.nova();
      spawnShockwave(rocket.position, 0xff6238, 22);
      shakeAmount = Math.max(shakeAmount, 0.55);
      showBanner('NOVA SHOCKWAVE!', 'SECTOR CLEARED', 1800);
      for (const a of [...asteroids]) {
        if (a.position.z > -78) {
          damageAsteroid(a, 9999);
        }
      }
    }

    scene.remove(pu);
    const idx = powerups.indexOf(pu);
    if (idx >= 0) powerups.splice(idx, 1);
    updateGameHUD();
  }

  function getTargetDirection(origin) {
    const baseDir = new THREE.Vector3(0, 0, -1);
    if (useMouseAim) {
      const aimPt = new THREE.Vector3(pointer.x * 16, pointer.y * 9, -45);
      baseDir.copy(aimPt).sub(origin).normalize();
    }

    let best = null;
    let bestScore = 999;
    for (const a of asteroids) {
      if (a.position.z >= origin.z - 2 || a.position.z < -72) continue;
      const toA = a.position.clone().sub(origin);
      const dist = toA.length();
      toA.normalize();
      const ang = baseDir.angleTo(toA);
      if (ang < 0.14 && dist < bestScore) {
        bestScore = dist;
        best = toA;
      }
    }
    if (best) {
      baseDir.lerp(best, 0.55).normalize();
    }
    return baseDir;
  }

  function spawnBolt(offsetVec, dir, isInfinity, spreadX = 0) {
    const color = isInfinity ? 0xffd24d : activeBuffs.triple > 0 ? 0x9bffb8 : 0x62f2ff;
    const radius = isInfinity ? 0.16 : 0.09;
    const len = isInfinity ? 1.8 : 1.1;

    const bolt = new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, len, 4, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.copy(rocket.position).add(offsetVec);

    const velDir = dir.clone();
    velDir.x += spreadX;
    velDir.normalize();

    bolt.userData = {
      v: velDir.multiplyScalar(isInfinity ? 2.4 : 1.95),
      life: 75,
      damage: isInfinity ? 9999 : 1,
      isInfinity,
    };
    scene.add(bolt);
    shots.push(bolt);
  }

  function shoot() {
    const now = performance.now();
    const cooldown = activeBuffs.rapid > 0 ? 85 : activeBuffs.infinity > 0 ? 120 : 155;
    if (now - lastShot < cooldown) return;
    lastShot = now;

    const isInfinity = activeBuffs.infinity > 0;
    const isTriple = activeBuffs.triple > 0;
    const isDouble = activeBuffs.double > 0 || isTriple;

    const noseOrigin = rocket.position.clone().add(new THREE.Vector3(0, 0, -2.5));
    const dir = getTargetDirection(noseOrigin);

    if (isTriple) {
      spawnBolt(new THREE.Vector3(-1.35, -0.04, -1.2), dir, isInfinity, -0.05);
      spawnBolt(new THREE.Vector3(0, 0, -2.5), dir, isInfinity, 0);
      spawnBolt(new THREE.Vector3(1.35, -0.04, -1.2), dir, isInfinity, 0.05);
    } else if (isDouble) {
      spawnBolt(new THREE.Vector3(-1.15, -0.04, -1.2), dir, isInfinity, 0);
      spawnBolt(new THREE.Vector3(1.15, -0.04, -1.2), dir, isInfinity, 0);
    } else {
      spawnBolt(new THREE.Vector3(0, 0, -2.5), dir, isInfinity, 0);
    }

    sound.shoot(isInfinity ? 'infinity' : isDouble ? 'double' : 'normal');
  }

  function removeAsteroid(a) {
    scene.remove(a);
    const i = asteroids.indexOf(a);
    if (i >= 0) asteroids.splice(i, 1);
  }

  function damageAsteroid(a, dmg = 1) {
    a.userData.hp -= dmg;

    if (a.userData.hp > 0) {
      sound.hit();
      burst(a.position, 0xffbd82, 9, 0.75);
      a.position.z -= 0.45;
      return;
    }

    const size = a.userData.size;
    const isBoss = a.userData.isBoss;
    sound.explosion(size);
    burst(a.position, isBoss ? 0xff7338 : a.userData.variant === 'ice' ? 0x8af5ff : 0xffaa66, isBoss ? 52 : 28, isBoss ? 1.5 : 1.05);
    spawnShockwave(a.position, isBoss ? 0xff8040 : dmg > 100 ? 0xffd24d : 0x62e8ff, size * 2.5);

    if (shakeEnabled) {
      shakeAmount = Math.max(shakeAmount, isBoss ? 0.65 : Math.min(0.28, size * 0.1));
    }

    comboTimer = 4.2;
    const pts = Math.round(100 * size * combo * (isBoss ? 4 : 1));
    score += pts;
    xp += Math.round(15 * size);
    credits += Math.round(6 * size);
    combo = Math.min(8, combo + 1);

    if (size > 1.85 && !isBoss) {
      for (let i = 0; i < 2; i++) {
        const mini = createAsteroid(size * 0.46, a.position.z, a.userData.variant, getSectorConfig(level).speedMult * 1.15);
        mini.position.copy(a.position).add(new THREE.Vector3((i === 0 ? -1 : 1) * 0.9, (Math.random() - 0.5) * 0.6, 0));
        mini.userData.hp = 1;
        scene.add(mini);
        asteroids.push(mini);
      }
    }

    if (isBoss || Math.random() < 0.2) {
      spawnPowerUp(a.position);
    } else if (Math.random() < 0.55) {
      const gem = createGem(a.position);
      scene.add(gem);
      gems.push(gem);
    }

    removeAsteroid(a);

    levelKills++;
    const sec = getSectorConfig(level);
    if (levelKills >= sec.target) {
      advanceLevel();
    }
    updateGameHUD();
  }

  // ---------- LOBBY PANELS ----------
  function openPanel(name) {
    const sub = document.getElementById('subpanel');
    const content = document.getElementById('panelContent');
    sub.classList.remove('hidden');

    let html = '';
    if (name === 'garage') {
      html = `<div class="eyebrow">HANGAR // LEVEL-UNLOCKABLE SKINS</div>
        <h2>ROCKET SKINS</h2>
        <p class="subnote">Reach higher Sector Levels in-game to unlock each skin for free, or unlock early using Credits!</p>
        ${ROCKET_SKINS.map((s) => {
          const owned = unlockedSkins.includes(s.id);
          const equipped = selectedSkin === s.id;
          const colHex = '#' + s.accentColor.toString(16).padStart(6, '0');
          let btnHtml = '';
          if (equipped) {
            btnHtml = `<button class="equipped" disabled>EQUIPPED</button>`;
          } else if (owned) {
            btnHtml = `<button data-equip="${s.id}">EQUIP</button>`;
          } else {
            btnHtml = `<button data-buy="${s.id}">LVL ${s.unlockLevel} OR ${s.cost} CR</button>`;
          }
          return `<div class="panel-row">
            <div>
              <strong><span class="skin-swatch" style="background:${colHex}"></span>${s.name}</strong>
              <small>Unlocks at Level ${s.unlockLevel} · ${s.tagline}</small>
            </div>
            ${btnHtml}
          </div>`;
        }).join('')}`;
    } else if (name === 'missions') {
      html = `<div class="eyebrow">TACTICAL OPERATIONS</div>
        <h2>SELECT MODE</h2>
        <p class="subnote">Infinite space travel with escalating sector levels, power-ups, and boss asteroids.</p>
        <div class="panel-row"><div><strong>SECTOR CAMPAIGN (LEVELS)</strong><small>Advance through Sector Levels 1–6+ &amp; unlock new rocket skins</small></div><button data-mode="CAMPAIGN">LAUNCH</button></div>
        <div class="panel-row"><div><strong>INFINITE SPACE ENDLESS</strong><small>Non-stop hyperspace asteroid smash with continuous level scaling</small></div><button data-mode="ENDLESS">LAUNCH</button></div>`;
    } else if (name === 'profile') {
      html = `<div class="eyebrow">PILOT TELEMETRY</div>
        <h2>COMMANDER PROFILE</h2>
        <div class="panel-row"><div><strong>MAX LEVEL REACHED</strong><small>Highest cosmic sector conquered</small></div><strong>LVL ${String(maxLevel).padStart(2, '0')}</strong></div>
        <div class="panel-row"><div><strong>CAREER HIGH SCORE</strong><small>All-time Space Smash record</small></div><strong>${high.toLocaleString()}</strong></div>
        <div class="panel-row"><div><strong>ROCKET SKINS UNLOCKED</strong><small>Collect all 6 custom spacecraft</small></div><strong>${unlockedSkins.length} / ${ROCKET_SKINS.length}</strong></div>
        <div class="panel-row"><div><strong>CREDITS</strong><small>Earned from smashing asteroids &amp; gems</small></div><strong>${credits.toLocaleString()} CR</strong></div>`;
    } else if (name === 'settings') {
      html = `<div class="eyebrow">SYSTEM CONFIGURATION</div>
        <h2>SETTINGS</h2>
        <div class="panel-row"><div><strong>GRAPHICS QUALITY</strong><small>Toggle high-DPI 3D rendering</small></div><button id="qualityBtn">${renderer.getPixelRatio() > 1 ? 'HIGH' : 'STANDARD'}</button></div>
        <div class="panel-row"><div><strong>CAMERA SHAKE</strong><small>Explosion &amp; impact feedback</small></div><button id="shakeBtn">${shakeEnabled ? 'ON' : 'OFF'}</button></div>
        <div class="panel-row"><div><strong>SOUND EFFECTS</strong><small>Procedural sci-fi audio</small></div><button id="settingsMuteBtn">${sound.muted ? 'MUTED' : 'ON'}</button></div>`;
    }

    content.innerHTML = html;

    content.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => startGame(b.dataset.mode)));
    content.querySelectorAll('[data-equip]').forEach((b) => {
      b.onclick = () => {
        equipSkin(b.dataset.equip, true);
        sound.powerup();
        openPanel('garage');
        setToast('ROCKET SKIN EQUIPPED');
      };
    });
    content.querySelectorAll('[data-buy]').forEach((b) => {
      b.onclick = () => {
        const skin = ROCKET_SKINS.find((x) => x.id === b.dataset.buy);
        if (!skin) return;
        if (credits >= skin.cost) {
          credits -= skin.cost;
          unlockedSkins.push(skin.id);
          equipSkin(skin.id, true);
          sound.levelUp();
          openPanel('garage');
          setToast(`UNLOCKED & EQUIPPED ${skin.name}!`);
        } else {
          setToast(`NEED ${skin.cost} CR OR REACH LEVEL ${skin.unlockLevel}`);
        }
      };
    });

    const qBtn = document.getElementById('qualityBtn');
    if (qBtn) {
      qBtn.onclick = () => {
        const highMode = qBtn.textContent !== 'HIGH';
        renderer.setPixelRatio(highMode ? Math.min(devicePixelRatio, 2) : 1);
        qBtn.textContent = highMode ? 'HIGH' : 'STANDARD';
      };
    }
    const shBtn = document.getElementById('shakeBtn');
    if (shBtn) {
      shBtn.onclick = () => {
        shakeEnabled = !shakeEnabled;
        shBtn.textContent = shakeEnabled ? 'ON' : 'OFF';
      };
    }
    const smBtn = document.getElementById('settingsMuteBtn');
    if (smBtn) {
      smBtn.onclick = () => {
        toggleAudio();
        smBtn.textContent = sound.muted ? 'MUTED' : 'ON';
      };
    }
  }

  function toggleAudio() {
    const muted = sound.toggleMute();
    const icon = muted ? '🔇' : '🔊';
    document.getElementById('muteBtn').textContent = icon;
    document.getElementById('hudMuteBtn').textContent = icon;
  }

  // ---------- WIRE UP LOBBY & HUD BUTTONS ----------
  document.getElementById('startBtn').onclick = () => startGame('CAMPAIGN');
  document.getElementById('endlessBtn').onclick = () => startGame('ENDLESS');
  document.getElementById('garageBtn').onclick = () => openPanel('garage');
  document.getElementById('closePanel').onclick = () => document.getElementById('subpanel').classList.add('hidden');
  document.getElementById('muteBtn').onclick = toggleAudio;
  document.getElementById('hudMuteBtn').onclick = toggleAudio;

  document.querySelectorAll('.dock-item').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.dock-item').forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected');
      if (b.dataset.panel === 'home') {
        document.getElementById('subpanel').classList.add('hidden');
      } else {
        openPanel(b.dataset.panel);
      }
    };
  });

  function togglePause() {
    if (!playing) return;
    paused = !paused;
    if (paused) {
      document.getElementById('overlayTitle').textContent = 'MISSION PAUSED';
      document.getElementById('overlayText').textContent = 'Ship holding steady in deep space.';
      document.getElementById('resumeBtn').classList.remove('hidden');
      document.getElementById('overlay').classList.remove('hidden');
    } else {
      document.getElementById('overlay').classList.add('hidden');
    }
  }

  document.getElementById('pauseBtn').onclick = togglePause;
  document.getElementById('resumeBtn').onclick = () => {
    paused = false;
    document.getElementById('overlay').classList.add('hidden');
  };
  document.getElementById('restartBtn').onclick = () => startGame(mode);
  document.getElementById('quitBtn').onclick = () => {
    playing = false;
    paused = false;
    clearEntities();
    document.getElementById('overlay').classList.add('hidden');
    document.getElementById('gameHUD').classList.add('hidden');
    document.getElementById('lobby').classList.remove('hidden');
    updateLobbyStats();
  };

  // ---------- ON-SCREEN CONTROLS ----------
  function bindHoldButton(el, flagName) {
    const setFlag = (val) => {
      virtualInput[flagName] = val;
      el.classList.toggle('active', val);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sound.init();
      el.setPointerCapture(e.pointerId);
      setFlag(true);
    });
    const release = (e) => {
      e.stopPropagation();
      setFlag(false);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }

  bindHoldButton(document.getElementById('leftBtn'), 'leftBtn');
  bindHoldButton(document.getElementById('rightBtn'), 'rightBtn');
  bindHoldButton(document.getElementById('boostBtn'), 'boostBtn');
  bindHoldButton(document.getElementById('fireBtn'), 'fireBtn');

  const joyBase = document.getElementById('joystickBase');
  const joyKnob = document.getElementById('joystickKnob');
  let joyPointerId = null;

  function updateJoystick(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    virtualInput.joyX = dx / maxR;
    virtualInput.joyY = -(dy / maxR);
    useMouseAim = false;
  }

  function resetJoystick() {
    joyPointerId = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    virtualInput.joyX = 0;
    virtualInput.joyY = 0;
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    sound.init();
    joyPointerId = e.pointerId;
    joyBase.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointerup', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });
  joyBase.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (e.code === 'Space') e.preventDefault();
    if ((k === 'p' || e.key === 'Escape') && playing) togglePause();
  });
  addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / innerHeight) * 2 + 1;
      useMouseAim = true;
    }
  });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && playing && !paused) {
      sound.init();
      mouseDown = true;
    }
  });
  addEventListener('pointerup', () => {
    mouseDown = false;
  });

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  // ---------- ANIMATION LOOP ----------
  function streamStarLayer(pts, speedZ, dt) {
    const posAttr = pts.geometry.attributes.position;
    const arr = posAttr.array;
    const { count, zMin, zMax } = pts.userData;
    for (let i = 0; i < count; i++) {
      const idx = i * 3 + 2;
      arr[idx] += speedZ * dt;
      if (arr[idx] > zMax) {
        arr[idx] = zMin;
        arr[i * 3] = (Math.random() - 0.5) * pts.userData.spreadX;
        arr[i * 3 + 1] = (Math.random() - 0.5) * pts.userData.spreadY;
      }
    }
    posAttr.needsUpdate = true;
  }

  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 16.67, 2.2);
    const dtSec = dt * (16.67 / 1000);
    lastTime = now;

    scene.fog.color.lerp(targetFogColor, 0.03 * dt);

    const isBoosting = playing && !paused && (keys[' '] || keys['space'] || virtualInput.boostBtn);
    const warpSpeed = playing ? (isBoosting ? 1.65 : 0.65) : 0.22;

    streamStarLayer(farStars, warpSpeed * 0.45, dt);
    streamStarLayer(nearStars, warpSpeed * 1.15, dt);

    const dArr = speedDust.geometry.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      dArr[i * 3 + 2] += warpSpeed * 2.1 * dt;
      if (dArr[i * 3 + 2] > 20) {
        dArr[i * 3 + 2] = -95;
        dArr[i * 3] = (Math.random() - 0.5) * 42;
        dArr[i * 3 + 1] = (Math.random() - 0.5) * 24;
      }
    }
    speedDust.geometry.attributes.position.needsUpdate = true;
    speedDust.material.opacity = isBoosting ? 0.9 : playing ? 0.45 : 0.25;

    for (const n of nebulae) {
      n.position.z += warpSpeed * 0.08 * dt;
      n.rotation.z += 0.0002 * dt;
      if (n.position.z > 40) {
        n.position.z = -380;
        n.position.x = (Math.random() - 0.5) * 140;
        n.position.y = (Math.random() - 0.5) * 70;
      }
    }

    for (const p of planets) {
      p.rotation.y += 0.0009 * dt;
      p.position.z += warpSpeed * 0.12 * dt;
      if (p.position.z > 35) {
        p.position.z = -460;
        p.position.x = (Math.random() > 0.5 ? 1 : -1) * (32 + Math.random() * 28);
        p.position.y = (Math.random() - 0.5) * 26;
      }
    }

    const flicker = 0.88 + Math.sin(now * 0.045) * 0.14 + Math.random() * 0.08;
    const boostScale = isBoosting ? 1.55 : 1.0;
    for (const f of rocket.userData.flames) {
      f.scale.set(1, flicker * boostScale, 1);
    }
    for (const sp of rocket.userData.flameSprites) {
      sp.scale.setScalar(1.05 * flicker * boostScale);
    }
    rocket.userData.engineGlow.intensity = (isBoosting ? 10 : 5) * flicker;

    if (!playing) {
      rocket.position.set(3.2, Math.sin(now * 0.0018) * 0.35, 5.2);
      rocket.rotation.y = Math.sin(now * 0.0008) * 0.25 - 0.2;
      rocket.rotation.z = Math.cos(now * 0.0011) * 0.08;
      rocket.rotation.x = 0.06;
      camera.fov = THREE.MathUtils.lerp(camera.fov, 58, 0.08);
      camera.updateProjectionMatrix();
      camera.position.set(0, 2.2, 12.5);
    } else if (!paused) {
      elapsed += dt;
      distanceLY += (isBoosting ? 0.045 : 0.02) * dt;

      let hudDirty = false;
      for (const k of Object.keys(activeBuffs)) {
        if (activeBuffs[k] > 0) {
          activeBuffs[k] = Math.max(0, activeBuffs[k] - dtSec);
          hudDirty = true;
        }
      }
      rocket.userData.shieldGroup.visible = activeBuffs.shield > 0;
      if (activeBuffs.shield > 0) {
        rocket.userData.shieldGroup.rotation.y += 0.025 * dt;
      }

      if (combo > 1) {
        comboTimer -= dtSec;
        if (comboTimer <= 0) {
          combo = 1;
          hudDirty = true;
        }
      }

      const kbX = (keys.a || keys.arrowleft ? -1 : 0) + (keys.d || keys.arrowright ? 1 : 0);
      const kbY = (keys.w || keys.arrowup ? 1 : 0) + (keys.s || keys.arrowdown ? -1 : 0);
      const btnX = (virtualInput.leftBtn ? -1 : 0) + (virtualInput.rightBtn ? 1 : 0);
      if (kbX !== 0 || kbY !== 0 || btnX !== 0) useMouseAim = false;

      const moveX = THREE.MathUtils.clamp(kbX + btnX + virtualInput.joyX, -1.15, 1.15);
      const moveY = THREE.MathUtils.clamp(kbY + virtualInput.joyY, -1.15, 1.15);

      const moveSpeed = isBoosting ? 0.28 : 0.19;
      rocket.position.x = THREE.MathUtils.clamp(rocket.position.x + moveX * moveSpeed * dt, -11.5, 11.5);
      rocket.position.y = THREE.MathUtils.clamp(rocket.position.y + moveY * moveSpeed * dt, -6.2, 6.2);

      rocket.rotation.z = THREE.MathUtils.lerp(rocket.rotation.z, -moveX * 0.42, 0.12 * dt);
      rocket.rotation.x = THREE.MathUtils.lerp(rocket.rotation.x, moveY * 0.24, 0.12 * dt);
      rocket.rotation.y = THREE.MathUtils.lerp(rocket.rotation.y, -moveX * 0.12, 0.1 * dt);

      const targetFov = isBoosting ? 70 : 60;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1 * dt);
        camera.updateProjectionMatrix();
      }
      const camTargetX = rocket.position.x * 0.28;
      const camTargetY = rocket.position.y * 0.22 + 2.2;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTargetX, 0.09 * dt);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, camTargetY, 0.09 * dt);

      if (shakeAmount > 0.005) {
        camera.position.x += (Math.random() - 0.5) * shakeAmount;
        camera.position.y += (Math.random() - 0.5) * shakeAmount;
        shakeAmount *= 0.88;
      } else {
        shakeAmount = 0;
      }

      const ch = document.getElementById('crosshair');
      if (useMouseAim) {
        ch.style.left = `${(pointer.x * 0.5 + 0.5) * 100}%`;
        ch.style.top = `${(-pointer.y * 0.5 + 0.5) * 100}%`;
      } else {
        ch.style.left = '50%';
        ch.style.top = '48%';
      }

      if (mouseDown || virtualInput.fireBtn || keys.f || keys.j) {
        shoot();
      }

      spawnClock += dt;
      const spawnInterval = Math.max(15, 44 - level * 3.5);
      if (spawnClock > spawnInterval) {
        spawnClock = 0;
        spawnAsteroid(-86);
      }

      powerupClock += dtSec;
      if (powerupClock > 9.5) {
        powerupClock = 0;
        spawnPowerUp();
      }

      for (const a of [...asteroids]) {
        a.position.z += a.userData.speed * dt * (isBoosting ? 1.35 : 1);
        a.rotation.x += a.userData.spin.x * dt;
        a.rotation.y += a.userData.spin.y * dt;
        a.rotation.z += a.userData.spin.z * dt;

        if (a.position.z > rocket.position.z - 2.2 && a.position.z < rocket.position.z + 2.0) {
          const hitDist = a.userData.size + 1.15;
          if (a.position.distanceTo(rocket.position) < hitDist) {
            if (activeBuffs.shield > 0) {
              sound.shieldBlock();
              burst(a.position, 0x45ff98, 22, 1);
              removeAsteroid(a);
            } else {
              sound.damage();
              burst(a.position, 0xff5544, 28, 1.1);
              spawnShockwave(rocket.position, 0xff4438, 4.5);
              if (shakeEnabled) shakeAmount = Math.max(shakeAmount, 0.5);
              const dmg = Math.max(10, Math.round(a.userData.size * 9));
              hull -= dmg;
              combo = 1;
              removeAsteroid(a);
              if (hull <= 0) {
                hull = 0;
                updateGameHUD();
                endGame();
                break;
              }
            }
            hudDirty = true;
            continue;
          }
        }

        if (a.position.z > 16) {
          removeAsteroid(a);
        }
      }

      for (const s of [...shots]) {
        s.position.addScaledVector(s.userData.v, dt);
        s.userData.life -= dt;
        if (s.userData.life <= 0) {
          scene.remove(s);
          shots.splice(shots.indexOf(s), 1);
          continue;
        }

        for (const a of [...asteroids]) {
          if (s.position.distanceTo(a.position) < a.userData.size * 1.02 + 0.35) {
            damageAsteroid(a, s.userData.damage);
            if (!s.userData.isInfinity) {
              scene.remove(s);
              shots.splice(shots.indexOf(s), 1);
            }
            break;
          }
        }
      }

      for (const pu of [...powerups]) {
        pu.position.z += pu.userData.speed * dt * (isBoosting ? 1.25 : 1);
        pu.userData.core.rotation.y += 0.05 * dt;
        pu.userData.ring1.rotation.z += 0.04 * dt;
        pu.userData.ring2.rotation.x += 0.045 * dt;

        const dist = pu.position.distanceTo(rocket.position);
        const magnetRadius = activeBuffs.rapid > 0 ? 14 : 5.5;
        if (dist < magnetRadius) {
          pu.position.lerp(rocket.position, (activeBuffs.rapid > 0 ? 0.14 : 0.07) * dt);
        }
        if (dist < 2.2) {
          collectPowerUp(pu);
          continue;
        }
        if (pu.position.z > 16) {
          scene.remove(pu);
          powerups.splice(powerups.indexOf(pu), 1);
        }
      }

      for (const g of [...gems]) {
        g.position.z += g.userData.speed * dt * (isBoosting ? 1.25 : 1);
        g.position.x += g.userData.drift.x * dt;
        g.position.y += g.userData.drift.y * dt;
        g.rotation.y += g.userData.spin * dt;
        g.rotation.x += g.userData.spin * 0.5 * dt;

        const dist = g.position.distanceTo(rocket.position);
        const magR = activeBuffs.rapid > 0 ? 15 : 6.2;
        if (dist < magR) {
          g.position.lerp(rocket.position, (activeBuffs.rapid > 0 ? 0.16 : 0.09) * dt);
        }
        if (dist < 2.0) {
          sound.gem();
          credits += 15;
          score += 50 * combo;
          burst(g.position, 0x62f7ff, 10, 0.7);
          scene.remove(g);
          gems.splice(gems.indexOf(g), 1);
          hudDirty = true;
          continue;
        }
        if (g.position.z > 16) {
          scene.remove(g);
          gems.splice(gems.indexOf(g), 1);
        }
      }

      if (hudDirty || Math.floor(elapsed) % 6 === 0) {
        updateGameHUD();
      }
    }

    for (const p of [...particles]) {
      p.position.addScaledVector(p.userData.v, dt);
      p.rotation.x += p.userData.spin.x * dt;
      p.rotation.y += p.userData.spin.y * dt;
      p.userData.life -= dt;
      p.material.opacity = Math.max(0, p.userData.life / p.userData.maxLife);
      p.scale.multiplyScalar(0.975);
      if (p.userData.life <= 0) {
        scene.remove(p);
        particles.splice(particles.indexOf(p), 1);
      }
    }

    for (const sw of [...shockwaves]) {
      sw.userData.age += dt;
      const t = sw.userData.age / sw.userData.duration;
      const scale = 1 + t * sw.userData.maxRadius;
      sw.scale.setScalar(scale);
      sw.material.opacity = Math.max(0, 1 - t);
      if (t >= 1) {
        scene.remove(sw);
        shockwaves.splice(shockwaves.indexOf(sw), 1);
      }
    }

    renderer.render(scene, camera);
  }

  if (sound.muted) {
    document.getElementById('muteBtn').textContent = '🔇';
    document.getElementById('hudMuteBtn').textContent = '🔇';
  }
  updateLobbyStats();
  requestAnimationFrame(animate);
})();

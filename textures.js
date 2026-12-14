(function () {
  window.SS3D = window.SS3D || {};

  function setSRGB(tex) {
    if ('colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { c, ctx: c.getContext('2d') };
  }

  function hash2d(x, y, seed = 1) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise(x, y, seed = 1) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash2d(xi, yi, seed);
    const b = hash2d(xi + 1, yi, seed);
    const c = hash2d(xi, yi + 1, seed);
    const d = hash2d(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y, octaves = 4, seed = 1) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      val += amp * valueNoise(x * freq, y * freq, seed + i * 17);
      freq *= 2.02;
      amp *= 0.5;
    }
    return val;
  }

  const cache = {};

  function getGlowTexture() {
    if (cache.glow) return cache.glow;
    const { c, ctx } = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = setSRGB(new THREE.CanvasTexture(c));
    cache.glow = tex;
    return tex;
  }

  function getRocketHullTextures() {
    if (cache.hull) return cache.hull;
    const w = 512, h = 512;
    const { c: diffC, ctx: diff } = makeCanvas(w, h);
    const { c: bumpC, ctx: bump } = makeCanvas(w, h);

    diff.fillStyle = '#d4dde6';
    diff.fillRect(0, 0, w, h);
    bump.fillStyle = '#808080';
    bump.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 2) {
      const shade = 212 + Math.floor((Math.random() - 0.5) * 18);
      diff.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`;
      diff.fillRect(0, y, w, 2);
    }

    const cols = 8, rows = 8;
    const pw = w / cols, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let cl = 0; cl < cols; cl++) {
        const x = cl * pw;
        const y = r * ph;
        const delta = Math.floor((hash2d(cl, r, 9) - 0.5) * 26);
        diff.fillStyle = `rgba(${180 + delta},${192 + delta},${205 + delta},0.35)`;
        diff.fillRect(x + 2, y + 2, pw - 4, ph - 4);

        diff.strokeStyle = 'rgba(40,56,72,0.55)';
        diff.lineWidth = 2;
        diff.strokeRect(x + 1, y + 1, pw - 2, ph - 2);

        bump.strokeStyle = '#383838';
        bump.lineWidth = 2;
        bump.strokeRect(x + 1, y + 1, pw - 2, ph - 2);

        const rivets = [
          [x + 6, y + 6],
          [x + pw - 6, y + 6],
          [x + 6, y + ph - 6],
          [x + pw - 6, y + ph - 6],
        ];
        for (const [rx, ry] of rivets) {
          diff.fillStyle = 'rgba(255,255,255,0.45)';
          diff.beginPath();
          diff.arc(rx, ry, 1.4, 0, Math.PI * 2);
          diff.fill();

          bump.fillStyle = '#cccccc';
          bump.beginPath();
          bump.arc(rx, ry, 1.5, 0, Math.PI * 2);
          bump.fill();
        }
      }
    }

    const map = setSRGB(new THREE.CanvasTexture(diffC));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    cache.hull = { map, bumpMap };
    return cache.hull;
  }

  function getAsteroidTextures(variant = 'rock') {
    const key = `ast_${variant}`;
    if (cache[key]) return cache[key];

    const size = 256;
    const { c: diffC, ctx: diff } = makeCanvas(size, size);
    const { c: bumpC, ctx: bump } = makeCanvas(size, size);
    const { c: emisC, ctx: emis } = makeCanvas(size, size);

    const diffImg = diff.createImageData(size, size);
    const bumpImg = bump.createImageData(size, size);
    const emisImg = emis.createImageData(size, size);

    const seed = variant === 'iron' ? 21 : variant === 'ice' ? 43 : variant === 'magma' ? 67 : 11;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const nx = (x / size) * 7.5;
        const ny = (y / size) * 7.5;
        const n1 = fbm(nx, ny, 4, seed);
        const n2 = fbm(nx * 2.7, ny * 2.7, 3, seed + 50);
        const ridge = 1 - Math.abs(n2 * 2 - 1);

        let r = 110, g = 96, b = 86;
        if (variant === 'rock') {
          const base = 75 + n1 * 90 + ridge * 22;
          r = base * 1.06;
          g = base * 0.94;
          b = base * 0.84;
        } else if (variant === 'iron') {
          const base = 68 + n1 * 95 + ridge * 45;
          r = base * 0.92;
          g = base * 0.98;
          b = base * 1.08;
        } else if (variant === 'ice') {
          const base = 115 + n1 * 95 + ridge * 35;
          r = base * 0.72;
          g = base * 0.95;
          b = Math.min(255, base * 1.18);
        } else if (variant === 'magma') {
          const base = 52 + n1 * 65;
          r = base * 1.08;
          g = base * 0.82;
          b = base * 0.78;
        }

        diffImg.data[idx] = Math.min(255, Math.max(0, r));
        diffImg.data[idx + 1] = Math.min(255, Math.max(0, g));
        diffImg.data[idx + 2] = Math.min(255, Math.max(0, b));
        diffImg.data[idx + 3] = 255;

        const hVal = Math.min(255, Math.max(0, Math.floor((n1 * 0.65 + ridge * 0.35) * 255)));
        bumpImg.data[idx] = hVal;
        bumpImg.data[idx + 1] = hVal;
        bumpImg.data[idx + 2] = hVal;
        bumpImg.data[idx + 3] = 255;

        if (variant === 'magma') {
          const crack = Math.max(0, 1 - Math.abs(n2 - 0.5) * 14);
          emisImg.data[idx] = Math.min(255, Math.floor(crack * 255));
          emisImg.data[idx + 1] = Math.min(255, Math.floor(crack * 110));
          emisImg.data[idx + 2] = Math.min(255, Math.floor(crack * 20));
          emisImg.data[idx + 3] = 255;
        } else {
          emisImg.data[idx + 3] = 255;
        }
      }
    }

    diff.putImageData(diffImg, 0, 0);
    bump.putImageData(bumpImg, 0, 0);
    emis.putImageData(emisImg, 0, 0);

    const craterCount = 14;
    for (let i = 0; i < craterCount; i++) {
      const cx = hash2d(i, 3, seed) * size;
      const cy = hash2d(i, 7, seed) * size;
      const rad = 8 + hash2d(i, 11, seed) * 24;

      const cg = bump.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      cg.addColorStop(0, 'rgba(18,18,18,0.85)');
      cg.addColorStop(0.7, 'rgba(42,42,42,0.55)');
      cg.addColorStop(0.88, 'rgba(220,220,220,0.45)');
      cg.addColorStop(1, 'rgba(128,128,128,0)');
      bump.fillStyle = cg;
      bump.beginPath();
      bump.arc(cx, cy, rad, 0, Math.PI * 2);
      bump.fill();

      const dg = diff.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      dg.addColorStop(0, 'rgba(18,15,14,0.45)');
      dg.addColorStop(0.75, 'rgba(30,26,24,0.22)');
      dg.addColorStop(0.92, 'rgba(210,200,190,0.16)');
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      diff.fillStyle = dg;
      diff.beginPath();
      diff.arc(cx, cy, rad, 0, Math.PI * 2);
      diff.fill();
    }

    const map = setSRGB(new THREE.CanvasTexture(diffC));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    let emissiveMap = null;
    if (variant === 'magma') {
      emissiveMap = setSRGB(new THREE.CanvasTexture(emisC));
      emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
    }

    cache[key] = { map, bumpMap, emissiveMap };
    return cache[key];
  }

  function getPlanetTexture(palette = 0) {
    const key = `planet_${palette}`;
    if (cache[key]) return cache[key];

    const w = 512, h = 256;
    const { c, ctx } = makeCanvas(w, h);
    const img = ctx.createImageData(w, h);

    const palettes = [
      [[148, 88, 72], [218, 165, 118], [76, 52, 74]],
      [[44, 112, 178], [116, 198, 232], [24, 58, 108]],
      [[138, 102, 178], [212, 134, 196], [42, 34, 88]],
      [[176, 128, 62], [238, 202, 124], [86, 54, 34]],
    ];
    const [c1, c2, c3] = palettes[palette % palettes.length];

    for (let y = 0; y < h; y++) {
      const lat = y / h;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const turb = fbm((x / w) * 6, lat * 12, 4, palette * 31 + 5);
        const band = Math.sin((lat * 14 + turb * 2.4) * Math.PI) * 0.5 + 0.5;
        const storm = fbm((x / w) * 14, lat * 14, 3, palette * 13 + 2);
        const mix = band * 0.72 + storm * 0.28;

        const col = mix < 0.5
          ? [
              c3[0] + (c1[0] - c3[0]) * (mix * 2),
              c3[1] + (c1[1] - c3[1]) * (mix * 2),
              c3[2] + (c1[2] - c3[2]) * (mix * 2),
            ]
          : [
              c1[0] + (c2[0] - c1[0]) * ((mix - 0.5) * 2),
              c1[1] + (c2[1] - c1[1]) * ((mix - 0.5) * 2),
              c1[2] + (c2[2] - c1[2]) * ((mix - 0.5) * 2),
            ];

        img.data[idx] = Math.min(255, col[0]);
        img.data[idx + 1] = Math.min(255, col[1]);
        img.data[idx + 2] = Math.min(255, col[2]);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    const tex = setSRGB(new THREE.CanvasTexture(c));
    cache[key] = tex;
    return tex;
  }

  function getRingTexture() {
    if (cache.ring) return cache.ring;
    const { c, ctx } = makeCanvas(512, 64);
    for (let x = 0; x < 512; x++) {
      const t = x / 512;
      const density = Math.sin(t * 48) * 0.25 + Math.sin(t * 17) * 0.35 + 0.55;
      const edgeFade = Math.sin(t * Math.PI);
      const gap = (t > 0.56 && t < 0.61) || (t > 0.28 && t < 0.31) ? 0.12 : 1;
      const alpha = Math.max(0, Math.min(1, density * edgeFade * gap)) * 0.75;
      ctx.fillStyle = `rgba(${180 + Math.floor(t * 50)}, ${210 + Math.floor(density * 30)}, 245, ${alpha})`;
      ctx.fillRect(x, 0, 1, 64);
    }
    const tex = setSRGB(new THREE.CanvasTexture(c));
    cache.ring = tex;
    return tex;
  }

  function getNebulaTexture(colorA = 'rgba(40,145,235,0.42)', colorB = 'rgba(135,45,205,0.24)') {
    const key = `neb_${colorA}_${colorB}`;
    if (cache[key]) return cache[key];
    const { c, ctx } = makeCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);

    for (let i = 0; i < 16; i++) {
      const rx = 120 + hash2d(i, 1, 7) * 270;
      const ry = 120 + hash2d(i, 2, 7) * 270;
      const rad = 80 + hash2d(i, 3, 7) * 165;
      const g = ctx.createRadialGradient(rx, ry, 5, rx, ry, rad);
      g.addColorStop(0, i % 2 === 0 ? colorA : colorB);
      g.addColorStop(0.55, i % 2 === 0 ? colorB : 'rgba(20,55,115,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }

    for (let i = 0; i < 90; i++) {
      const sx = hash2d(i, 9, 13) * 512;
      const sy = hash2d(i, 12, 13) * 512;
      const sr = 0.6 + hash2d(i, 15, 13) * 1.4;
      ctx.fillStyle = `rgba(220,245,255,${0.35 + hash2d(i, 21, 13) * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = setSRGB(new THREE.CanvasTexture(c));
    cache[key] = tex;
    return tex;
  }

  window.SS3D.textures = {
    setSRGB,
    getGlowTexture,
    getRocketHullTextures,
    getAsteroidTextures,
    getPlanetTexture,
    getRingTexture,
    getNebulaTexture,
  };
})();

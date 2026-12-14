(function () {
  window.SS3D = window.SS3D || {};
  const {
    setSRGB,
    getAsteroidTextures,
    getGlowTexture,
    getPlanetTexture,
    getRingTexture,
    getRocketHullTextures,
  } = window.SS3D.textures;
  const { ROCKET_SKINS } = window.SS3D.skins;

  function buildRocket(skinOrId = 'nova') {
    const skin =
      typeof skinOrId === 'string'
        ? ROCKET_SKINS.find((s) => s.id === skinOrId) || ROCKET_SKINS[0]
        : skinOrId || ROCKET_SKINS[0];

    const { map: hullMap, bumpMap: hullBump } = getRocketHullTextures();
    const glowTex = getGlowTexture();

    const group = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({
      color: skin.hullColor,
      map: hullMap,
      bumpMap: hullBump,
      bumpScale: 0.03,
      metalness: 0.82,
      roughness: 0.25,
    });

    const wingMat = new THREE.MeshStandardMaterial({
      color: skin.wingColor,
      map: hullMap,
      bumpMap: hullBump,
      bumpScale: 0.025,
      metalness: 0.78,
      roughness: 0.32,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: skin.accentColor,
      emissive: skin.accentColor,
      emissiveIntensity: 1.35,
      metalness: 0.5,
      roughness: 0.2,
    });

    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x101822,
      metalness: 0.88,
      roughness: 0.35,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: skin.canopyColor,
      emissive: skin.canopyColor,
      emissiveIntensity: 0.25,
      metalness: 0.2,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.88,
    });

    const mainBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.56, 3.3, 24), hullMat);
    mainBody.rotation.x = Math.PI / 2;
    group.add(mainBody);

    const cowling = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.75, 24), wingMat);
    cowling.rotation.x = Math.PI / 2;
    cowling.position.z = 1.85;
    group.add(cowling);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.345, 1.45, 24), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -2.35;
    group.add(nose);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.07, 0.45, 12), accentMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -3.15;
    group.add(tip);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.5), wingMat);
    spine.position.set(0, 0.34, 0.45);
    group.add(spine);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 18), glassMat);
    canopy.scale.set(0.95, 0.85, 2.0);
    canopy.position.set(0, 0.31, -0.78);
    group.add(canopy);

    const canopyFrame = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 24), darkMetal);
    canopyFrame.scale.set(0.98, 1.4, 1);
    canopyFrame.rotation.x = Math.PI / 2;
    canopyFrame.position.set(0, 0.24, -0.78);
    group.add(canopyFrame);

    const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.95), wingMat);
    dorsalFin.position.set(0, 0.62, 1.35);
    dorsalFin.rotation.x = -0.35;
    group.add(dorsalFin);

    const dorsalTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.85), accentMat);
    dorsalTrim.position.set(0, 0.92, 1.45);
    dorsalTrim.rotation.x = -0.35;
    group.add(dorsalTrim);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.14, 24), accentMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.z = 0.25;
    group.add(stripe);

    const flames = [];
    const flameSprites = [];
    const muzzleAnchors = [];

    for (const s of [-1, 1]) {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.65);
      wingShape.lineTo(1.75 * s, -0.75);
      wingShape.lineTo(1.65 * s, -1.18);
      wingShape.lineTo(0, -0.85);
      wingShape.closePath();

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.rotation.x = Math.PI / 2;
      wing.position.set(s * 0.28, -0.04, 0.35);
      group.add(wing);

      const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.045, 0.06), accentMat);
      wingEdge.position.set(s * 1.12, -0.03, 0.42);
      wingEdge.rotation.y = s * -0.68;
      group.add(wingEdge);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 14), darkMetal);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(s * 1.92, -0.04, 0.95);
      group.add(pod);

      const podTip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.2, 12), accentMat);
      podTip.rotation.x = Math.PI / 2;
      podTip.position.set(s * 1.92, -0.04, 0.38);
      group.add(podTip);

      muzzleAnchors.push(new THREE.Vector3(s * 1.92, -0.04, 0.25));

      const stab = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.78), hullMat);
      stab.position.set(s * 0.66, 0.32, 1.45);
      stab.rotation.z = s * -0.42;
      group.add(stab);

      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 1.15), darkMetal);
      intake.position.set(s * 0.46, -0.16, 0.15);
      group.add(intake);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.48, 18), darkMetal);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(s * 0.25, -0.02, 2.28);
      group.add(nozzle);

      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 1.45, 16),
        new THREE.MeshBasicMaterial({
          color: skin.flameColor,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      outerFlame.rotation.x = Math.PI / 2;
      outerFlame.position.set(s * 0.25, -0.02, 3.15);
      group.add(outerFlame);

      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.9, 14),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      innerFlame.rotation.x = Math.PI / 2;
      innerFlame.position.set(s * 0.25, -0.02, 2.85);
      group.add(innerFlame);

      const fSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: skin.flameColor,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      fSprite.scale.set(1.1, 1.1, 1);
      fSprite.position.set(s * 0.25, -0.02, 2.6);
      group.add(fSprite);

      flames.push(outerFlame, innerFlame);
      flameSprites.push(fSprite);
    }

    if (skin.style === 'canard') {
      for (const s of [-1, 1]) {
        const canard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.34), accentMat);
        canard.position.set(s * 0.56, 0.02, -1.42);
        canard.rotation.y = s * -0.35;
        group.add(canard);
      }
    } else if (skin.style === 'solar') {
      for (const s of [-1, 1]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.52), accentMat);
        blade.position.set(s * 2.15, 0.16, 0.95);
        blade.rotation.z = s * 0.45;
        group.add(blade);
      }
    } else if (skin.style === 'quad') {
      for (const s of [-1, 1]) {
        const subWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.48), wingMat);
        subWing.position.set(s * 1.15, 0.28, 0.95);
        subWing.rotation.z = s * 0.28;
        group.add(subWing);
      }
    } else if (skin.style === 'halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 10, 48), accentMat);
      halo.position.set(0, 0.05, 1.35);
      group.add(halo);
    } else if (skin.style === 'omega') {
      for (const s of [-1, 1]) {
        const heavyBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.75, 14), hullMat);
        heavyBarrel.rotation.x = Math.PI / 2;
        heavyBarrel.position.set(s * 1.25, 0.14, -0.15);
        group.add(heavyBarrel);

        const glowTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), accentMat);
        glowTip.position.set(s * 1.25, 0.14, -1.05);
        group.add(glowTip);
      }
    }

    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(2.55, 32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x45ff98,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const shieldWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.57, 2),
      new THREE.MeshBasicMaterial({
        color: 0x7affbe,
        transparent: true,
        opacity: 0.26,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const shieldGroup = new THREE.Group();
    shieldGroup.add(shieldBubble, shieldWire);
    shieldGroup.visible = false;
    group.add(shieldGroup);

    const engineGlow = new THREE.PointLight(skin.flameColor, 5, 12);
    engineGlow.position.set(0, 0, 2.8);
    group.add(engineGlow);

    group.userData = {
      skin,
      flames,
      flameSprites,
      engineGlow,
      shieldGroup,
      muzzleAnchors,
    };

    return group;
  }

  function createAsteroid(size = 1.2, z = -75, variant = 'rock', speedMult = 1) {
    const detail = size > 2.2 ? 4 : 3;
    const geo = new THREE.IcosahedronGeometry(size, detail);
    const pos = geo.attributes.position;

    const craters = [];
    const craterCount = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < craterCount; i++) {
      craters.push({
        dir: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        radius: 0.28 + Math.random() * 0.34,
        depth: 0.14 + Math.random() * 0.14,
      });
    }

    const seed = Math.random() * 100;
    const v = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const stretchX = 0.85 + Math.random() * 0.38;
    const stretchY = 0.8 + Math.random() * 0.36;
    const stretchZ = 0.85 + Math.random() * 0.38;

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      dir.copy(v).normalize();

      const n1 = Math.sin(dir.x * 3.8 + seed) * Math.cos(dir.y * 3.4 - seed) * Math.sin(dir.z * 3.6 + seed * 0.7);
      const n2 = Math.sin(dir.x * 8.5 - seed * 1.3) * Math.cos(dir.y * 7.9 + seed) * 0.35;
      let disp = 1 + n1 * 0.19 + n2 * 0.08;

      for (const c of craters) {
        const angDist = dir.distanceTo(c.dir);
        if (angDist < c.radius) {
          const t = angDist / c.radius;
          if (t < 0.78) {
            const bowl = Math.cos((t / 0.78) * (Math.PI * 0.5));
            disp -= bowl * c.depth;
          } else {
            const rim = Math.sin(((t - 0.78) / 0.22) * Math.PI);
            disp += rim * c.depth * 0.26;
          }
        }
      }

      v.multiplyScalar(disp);
      v.x *= stretchX;
      v.y *= stretchY;
      v.z *= stretchZ;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();

    const tex = getAsteroidTextures(variant);
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: variant === 'ice' ? 0.08 : 0.16,
      metalness: variant === 'iron' ? 0.58 : variant === 'ice' ? 0.22 : 0.12,
      roughness: variant === 'iron' ? 0.45 : variant === 'ice' ? 0.32 : 0.86,
      emissive: variant === 'magma' ? new THREE.Color(0xff5a1f) : new THREE.Color(0x000000),
      emissiveMap: tex.emissiveMap || null,
      emissiveIntensity: variant === 'magma' ? 1.45 : 0,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 18, z);
    mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);

    const baseHp =
      variant === 'magma'
        ? Math.max(8, Math.round(size * 4))
        : variant === 'iron'
        ? Math.max(3, Math.ceil(size * 2))
        : size > 2.1
        ? 3
        : size > 1.3
        ? 2
        : 1;

    mesh.userData = {
      hp: baseHp,
      maxHp: baseHp,
      size,
      variant,
      isBoss: variant === 'magma' && size >= 3.2,
      spin: new THREE.Vector3(
        (Math.random() - 0.5) * 0.018,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.014
      ),
      speed: (0.14 + Math.random() * 0.14) * speedMult * (variant === 'ice' ? 1.25 : 1),
    };

    return mesh;
  }

  function makePowerupBadgeTexture(text, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 96);

    ctx.fillStyle = 'rgba(5, 16, 30, 0.85)';
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(10, 14, 236, 68, 18);
    } else {
      ctx.rect(10, 14, 236, 68);
    }
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 32px Orbitron, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorHex;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 12;
    ctx.fillText(text, 128, 49);

    return setSRGB(new THREE.CanvasTexture(c));
  }

  function createPowerUp(type, pos) {
    const group = new THREE.Group();
    const glowTex = getGlowTexture();

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.46, 0),
      new THREE.MeshStandardMaterial({
        color: type.color,
        emissive: type.color,
        emissiveIntensity: 1.5,
        metalness: 0.35,
        roughness: 0.15,
      })
    );
    group.add(core);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.045, 10, 32),
      new THREE.MeshBasicMaterial({ color: type.color, transparent: true, opacity: 0.9 })
    );
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.035, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    ring2.rotation.x = Math.PI / 2;
    group.add(ring1, ring2);

    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: type.color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.scale.set(2.8, 2.8, 1);
    group.add(aura);

    const badge = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makePowerupBadgeTexture(type.label, type.css),
        transparent: true,
        depthWrite: false,
      })
    );
    badge.scale.set(2.35, 0.88, 1);
    badge.position.set(0, 1.25, 0);
    group.add(badge);

    group.position.copy(pos);
    group.userData = {
      type,
      core,
      ring1,
      ring2,
      speed: 0.17,
    };
    return group;
  }

  function createGem(pos) {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0x62f7ff,
        emissive: 0x16b8ff,
        emissiveIntensity: 1.2,
        metalness: 0.6,
        roughness: 0.1,
      })
    );
    mesh.position.copy(pos);
    mesh.userData = {
      speed: 0.16,
      spin: 0.05 + Math.random() * 0.04,
      drift: new THREE.Vector3((Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.03, 0),
    };
    return mesh;
  }

  function createPlanet(palette = 0, hasRings = true, radius = 12) {
    const group = new THREE.Group();
    const tex = getPlanetTexture(palette);

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 48, 48),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.85,
        metalness: 0.06,
      })
    );
    group.add(body);

    const atmColors = [0x58a8ff, 0x70e4ff, 0xc878ff, 0xffbe58];
    const atm = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.045, 40, 40),
      new THREE.MeshBasicMaterial({
        color: atmColors[palette % atmColors.length],
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(atm);

    if (hasRings) {
      const ringGeo = new THREE.RingGeometry(radius * 1.35, radius * 2.15, 72);
      const uv = ringGeo.attributes.uv;
      const p = ringGeo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getX(i), p.getY(i));
        const u = (r - radius * 1.35) / (radius * 0.8);
        uv.setXY(i, u, 0.5);
      }
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          map: getRingTexture(),
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = 0.22;
      group.add(ring);
    }

    return group;
  }

  window.SS3D.entities = {
    buildRocket,
    createAsteroid,
    createPowerUp,
    createGem,
    createPlanet,
  };
})();

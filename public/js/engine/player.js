// WORLD FOOTBALL 27 - PRIME 3D Player & Kit Engine
// Camisas autênticas com listras reais (Flamengo, São Paulo, Barcelona, Botafogo, Real Madrid, etc.) e números nas costas

class Player {
  constructor(scene, config) {
    this.scene = scene;
    this.name = config.name || 'Craque';
    this.number = config.number || 10;
    this.role = config.role || 'MID';
    this.teamId = config.teamId || 0;
    this.teamData = config.teamData || null;
    this.isGoalkeeper = this.role === 'GK';
    this.isStar = !!config.isStar;

    this.stats = {
      speed: config.speed || 85,
      shooting: config.shooting || 82,
      stamina: 100
    };

    this.position = new THREE.Vector3(config.x || 0, 0, config.z || 0);
    this.homePos = new THREE.Vector3(config.x || 0, 0, config.z || 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.heading = config.teamId === 0 ? 0 : Math.PI;

    this.isControlled = false;
    this.isSprinting = false;
    this.isTackling = false;
    this.isShooting = false;
    this.isDiving = false;
    this.animTime = Math.random() * 10;
    this.actionTimer = 0;

    this.initMesh();
    this.initIndicator();
  }

  createJerseyTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const colors = this.teamData ? this.teamData.colors : {
      baseColor: this.teamId === 0 ? '#facc15' : '#7dd3fc',
      pattern: 'solid',
      shortsColor: '#ffffff'
    };

    if (this.isGoalkeeper) {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(0, 0, 256, 256);
    } else if (colors.pattern === 'horizontal-stripes') {
      // Estilo Flamengo (listras horizontais vermelho e preto)
      const numStripes = 8;
      const stripeH = 256 / numStripes;
      for (let i = 0; i < numStripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? colors.baseColor : colors.stripeColor;
        ctx.fillRect(0, i * stripeH, 256, stripeH);
      }
    } else if (colors.pattern === 'vertical-stripes') {
      // Estilo Barcelona / Botafogo / Atlético-MG (listras verticais)
      const numStripes = 6;
      const stripeW = 256 / numStripes;
      for (let i = 0; i < numStripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? colors.baseColor : (colors.stripeColor || '#ffffff');
        ctx.fillRect(i * stripeW, 0, stripeW, 256);
      }
    } else if (colors.pattern === 'chest-stripes') {
      // Estilo São Paulo FC (faixas horizontais no peito vermelho e preto)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#cc0000';
      ctx.fillRect(0, 90, 256, 24);
      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 114, 256, 24);
    } else {
      // Cores sólidas (Real Madrid, Palmeiras, City, Bayern, etc.)
      ctx.fillStyle = colors.baseColor || '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      // Detalhe de gola/manga
      ctx.fillStyle = colors.secondary ? '#' + colors.secondary.toString(16).padStart(6, '0') : '#facc15';
      ctx.fillRect(0, 0, 256, 24);
    }

    // Desenha o número do jogador nas costas
    ctx.fillStyle = (colors.pattern === 'vertical-stripes' && colors.baseColor === '#111111') ? '#facc15' : '#ffffff';
    ctx.font = 'bold 72px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillText(String(this.number), 128, 140);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  initMesh() {
    this.group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xa1623e, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    const jerseyTex = this.createJerseyTexture();
    const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65 });

    const shortsColor = this.isGoalkeeper ? 0x064e3b : (this.teamData?.colors?.shortsColor || 0xffffff);
    const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.7 });

    const socksColor = this.isGoalkeeper ? 0x10b981 : (this.teamData?.colors?.socks || 0xffffff);
    const socksMat = new THREE.MeshStandardMaterial({ color: socksColor, roughness: 0.7 });

    const bootsMat = new THREE.MeshStandardMaterial({
      color: this.isStar ? 0xf59e0b : 0x111111,
      roughness: 0.25,
      metalness: 0.3
    });

    // 1. Pelve
    const hipsGeo = new THREE.BoxGeometry(0.55, 0.28, 0.32);
    this.hips = new THREE.Mesh(hipsGeo, shortsMat);
    this.hips.position.y = 1.05;
    this.hips.castShadow = true;
    this.group.add(this.hips);

    // 2. Tronco / Manto Sagrado
    const torsoGeo = new THREE.BoxGeometry(0.62, 0.65, 0.36);
    this.torso = new THREE.Mesh(torsoGeo, jerseyMat);
    this.torso.position.y = 0.45;
    this.torso.castShadow = true;
    this.hips.add(this.torso);

    // 3. Cabeça
    const headGeo = new THREE.SphereGeometry(0.2, 16, 16);
    this.head = new THREE.Mesh(headGeo, skinMat);
    this.head.position.y = 0.52;
    this.head.castShadow = true;
    this.torso.add(this.head);

    const hairGeo = new THREE.SphereGeometry(0.21, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2.2);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.y = 0.04;
    this.head.add(hair);

    // 4. Braços
    this.arms = [];
    [-1, 1].forEach(side => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.40, 0.25, 0);

      const sleeveGeo = new THREE.BoxGeometry(0.18, 0.22, 0.18);
      const sleeve = new THREE.Mesh(sleeveGeo, jerseyMat);
      sleeve.position.y = -0.11;
      armGroup.add(sleeve);

      const armGeo = new THREE.BoxGeometry(0.14, 0.42, 0.14);
      const arm = new THREE.Mesh(armGeo, skinMat);
      arm.position.y = -0.36;
      arm.castShadow = true;
      armGroup.add(arm);

      this.torso.add(armGroup);
      this.arms.push(armGroup);
    });

    // 5. Pernas e Chuteiras
    this.legs = [];
    [-1, 1].forEach(side => {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.18, -0.14, 0);

      const thighGeo = new THREE.BoxGeometry(0.24, 0.44, 0.24);
      const thigh = new THREE.Mesh(thighGeo, shortsMat);
      thigh.position.y = -0.22;
      legGroup.add(thigh);

      const shinGeo = new THREE.BoxGeometry(0.20, 0.46, 0.20);
      const shin = new THREE.Mesh(shinGeo, socksMat);
      shin.position.y = -0.65;
      shin.castShadow = true;
      legGroup.add(shin);

      const bootGeo = new THREE.BoxGeometry(0.22, 0.14, 0.38);
      const boot = new THREE.Mesh(bootGeo, bootsMat);
      boot.position.set(0, -0.92, 0.08);
      boot.castShadow = true;
      legGroup.add(boot);

      this.hips.add(legGroup);
      this.legs.push(legGroup);
    });

    this.group.position.copy(this.position);
    this.scene.add(this.group);
  }

  initIndicator() {
    const shape = new THREE.Shape();
    shape.moveTo(-0.25, 0.35);
    shape.lineTo(0.25, 0.35);
    shape.lineTo(0, 0);
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      side: THREE.DoubleSide
    });

    this.indicator = new THREE.Mesh(geo, mat);
    this.indicator.position.y = 2.45;
    this.indicator.visible = false;
    this.group.add(this.indicator);
  }

  setControlled(flag) {
    this.isControlled = flag;
    this.indicator.visible = flag;
  }

  getForwardVector() {
    return new THREE.Vector3(Math.cos(this.heading), 0, Math.sin(this.heading));
  }

  update(dt, ball) {
    this.animTime += dt * 6.5;

    if (this.actionTimer > 0) {
      this.actionTimer -= dt;
      if (this.actionTimer <= 0) {
        this.isTackling = false;
        this.isShooting = false;
        this.isDiving = false;
      }
    }

    const maxSpeed = this.isSprinting ? 9.8 : 6.4;
    const currentSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.isMoving = currentSpeed > 0.2;

    if (this.isMoving) {
      const targetAngle = Math.atan2(this.velocity.z, this.velocity.x);
      let diff = targetAngle - this.heading;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.heading += diff * Math.min(1.0, dt * 14);

      if (this.isSprinting) {
        this.stats.stamina = Math.max(10, this.stats.stamina - dt * 6);
      }
    } else {
      this.stats.stamina = Math.min(100, this.stats.stamina + dt * 4);
    }

    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    this.position.x = Math.max(-52.5, Math.min(52.5, this.position.x));
    this.position.z = Math.max(-34, Math.min(34, this.position.z));

    this.group.position.copy(this.position);
    this.group.rotation.y = -this.heading + Math.PI / 2;

    this.animateBones(currentSpeed, dt);

    if (this.indicator.visible) {
      this.indicator.rotation.y += dt * 2.5;
      this.indicator.position.y = 2.45 + Math.sin(this.animTime * 1.5) * 0.08;
    }
  }

  animateBones(speed, dt) {
    if (this.isTackling) {
      this.hips.position.y = 0.45;
      this.legs[0].rotation.x = -1.4;
      this.legs[1].rotation.x = 0.5;
      this.torso.rotation.x = -0.4;
      return;
    }

    if (this.isShooting) {
      this.legs[0].rotation.x = -1.2;
      this.legs[1].rotation.x = 0.6;
      this.torso.rotation.x = 0.3;
      return;
    }

    if (this.isDiving) {
      this.hips.position.y = 0.8;
      this.group.rotation.z = this.teamId === 0 ? 1.2 : -1.2;
      this.arms[0].rotation.z = -1.5;
      this.arms[1].rotation.z = 1.5;
      return;
    }

    this.hips.position.y = 1.05;
    this.group.rotation.z = 0;
    this.torso.rotation.x = 0;

    if (speed > 0.3) {
      const freq = speed * 1.6;
      const legStride = Math.sin(this.animTime * freq) * 0.75;
      const armSwing = Math.cos(this.animTime * freq) * 0.65;

      this.legs[0].rotation.x = legStride;
      this.legs[1].rotation.x = -legStride;
      this.arms[0].rotation.x = -armSwing;
      this.arms[1].rotation.x = armSwing;
      this.torso.rotation.x = Math.min(0.28, speed * 0.03);
    } else {
      const breath = Math.sin(this.animTime * 0.5) * 0.04;
      this.legs[0].rotation.x = 0;
      this.legs[1].rotation.x = 0;
      this.arms[0].rotation.x = breath;
      this.arms[1].rotation.x = -breath;
      this.torso.position.y = 0.45 + breath * 0.5;
    }
  }

  performTackle() {
    if (this.isTackling) return;
    this.isTackling = true;
    this.actionTimer = 0.6;
    const fwd = this.getForwardVector();
    this.velocity.x = fwd.x * 12;
    this.velocity.z = fwd.z * 12;
    if (window.AudioManager) window.AudioManager.playTackle();
  }

  performShoot() {
    this.isShooting = true;
    this.actionTimer = 0.35;
  }

  dive(directionZ) {
    this.isDiving = true;
    this.actionTimer = 0.8;
    this.velocity.z = directionZ * 9;
  }

  destroy() {
    this.scene.remove(this.group);
  }
}

window.Player = Player;

// WORLD FOOTBALL 27 - PRIME 3D Player & Animation Engine
// Articulações 3D com animações de caminhada, corrida, chute, passe, drible, proteção, dividida, carrinho,
// salto/defesa do goleiro, cabeceio/disputa aérea e comemoração de gol

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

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
        passing: config.passing || 82,
        defense: config.defense || 78,
        stamina: 100
      };

      this.position = new THREE_REF.Vector3(config.x || 0, 0, config.z || 0);
      this.homePos = new THREE_REF.Vector3(config.x || 0, 0, config.z || 0);
      this.velocity = new THREE_REF.Vector3(0, 0, 0);
      this.heading = config.teamId === 0 ? 0 : Math.PI;

      // Estados de movimento e ações
      this.isControlled = false;
      this.isMoving = false;
      this.isSprinting = false;
      this.isDribbling = false;
      this.isShielding = false;
      this.isIntercepting = false;
      this.isPressing = false;

      // Estados de animação cronometrada
      this.isTackling = false;       // Carrinho (Slide Tackle)
      this.isStandingTackle = false; // Dividida em pé (Standing Tackle)
      this.isShooting = false;
      this.isPassing = false;
      this.isDiving = false;
      this.isSaving = false;
      this.saveType = 'hands';       // 'hands' | 'feet' | 'high'
      this.isJumping = false;
      this.isCelebrating = false;

      this.animTime = Math.random() * 10;
      this.actionTimer = 0;
      this.dribbleTimer = 0;
      this.dribbleSide = 1;
      this.tackleCooldown = 0;
      this.stunTimer = 0;

      this.group = null;
      this.hips = null;
      this.torso = null;
      this.head = null;
      this.arms = [];
      this.legs = [];
      this.indicator = null;
      this.shieldRing = null;

      if (this.scene && typeof document !== 'undefined') {
        this.initMesh();
        this.initIndicator();
      }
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
        ctx.fillStyle = this.teamId === 0 ? '#10b981' : '#f97316';
        ctx.fillRect(0, 0, 256, 256);
      } else if (colors.pattern === 'horizontal-stripes') {
        const numStripes = 8;
        const stripeH = 256 / numStripes;
        for (let i = 0; i < numStripes; i++) {
          ctx.fillStyle = i % 2 === 0 ? colors.baseColor : colors.stripeColor;
          ctx.fillRect(0, i * stripeH, 256, stripeH);
        }
      } else if (colors.pattern === 'vertical-stripes') {
        const numStripes = 6;
        const stripeW = 256 / numStripes;
        for (let i = 0; i < numStripes; i++) {
          ctx.fillStyle = i % 2 === 0 ? colors.baseColor : (colors.stripeColor || '#ffffff');
          ctx.fillRect(i * stripeW, 0, stripeW, 256);
        }
      } else if (colors.pattern === 'chest-stripes') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#cc0000';
        ctx.fillRect(0, 90, 256, 24);
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, 114, 256, 24);
      } else {
        ctx.fillStyle = colors.baseColor || '#ffffff';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = colors.secondary ? '#' + colors.secondary.toString(16).padStart(6, '0') : '#facc15';
        ctx.fillRect(0, 0, 256, 24);
      }

      ctx.fillStyle = (colors.pattern === 'vertical-stripes' && colors.baseColor === '#111111') ? '#facc15' : '#ffffff';
      ctx.font = 'bold 72px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6;
      ctx.fillText(String(this.number), 128, 140);

      return new THREE_REF.CanvasTexture(canvas);
    }

    initMesh() {
      this.group = new THREE_REF.Group();

      const skinMat = new THREE_REF.MeshStandardMaterial({ color: 0xa1623e, roughness: 0.6 });
      const hairMat = new THREE_REF.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

      const jerseyTex = this.createJerseyTexture();
      const jerseyMat = new THREE_REF.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65 });

      const shortsColor = this.isGoalkeeper ? 0x064e3b : (this.teamData?.colors?.shortsColor || 0xffffff);
      const shortsMat = new THREE_REF.MeshStandardMaterial({ color: shortsColor, roughness: 0.7 });

      const socksColor = this.isGoalkeeper ? 0x10b981 : (this.teamData?.colors?.socks || 0xffffff);
      const socksMat = new THREE_REF.MeshStandardMaterial({ color: socksColor, roughness: 0.7 });

      const bootsMat = new THREE_REF.MeshStandardMaterial({
        color: this.isStar ? 0xf59e0b : 0x111111,
        roughness: 0.25,
        metalness: 0.3
      });

      // Luvas do Goleiro
      const gloveMat = new THREE_REF.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

      // 1. Pelve
      const hipsGeo = new THREE_REF.BoxGeometry(0.55, 0.28, 0.32);
      this.hips = new THREE_REF.Mesh(hipsGeo, shortsMat);
      this.hips.position.y = 1.05;
      this.hips.castShadow = true;
      this.group.add(this.hips);

      // 2. Tronco
      const torsoGeo = new THREE_REF.BoxGeometry(0.62, 0.65, 0.36);
      this.torso = new THREE_REF.Mesh(torsoGeo, jerseyMat);
      this.torso.position.y = 0.45;
      this.torso.castShadow = true;
      this.hips.add(this.torso);

      // 3. Cabeça
      const headGeo = new THREE_REF.SphereGeometry(0.2, 16, 16);
      this.head = new THREE_REF.Mesh(headGeo, skinMat);
      this.head.position.y = 0.52;
      this.head.castShadow = true;
      this.torso.add(this.head);

      const hairGeo = new THREE_REF.SphereGeometry(0.21, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2.2);
      const hair = new THREE_REF.Mesh(hairGeo, hairMat);
      hair.position.y = 0.04;
      this.head.add(hair);

      // 4. Braços
      this.arms = [];
      [-1, 1].forEach(side => {
        const armGroup = new THREE_REF.Group();
        armGroup.position.set(side * 0.40, 0.25, 0);

        const sleeveGeo = new THREE_REF.BoxGeometry(0.18, 0.22, 0.18);
        const sleeve = new THREE_REF.Mesh(sleeveGeo, jerseyMat);
        sleeve.position.y = -0.11;
        armGroup.add(sleeve);

        const armGeo = new THREE_REF.BoxGeometry(0.14, 0.42, 0.14);
        const arm = new THREE_REF.Mesh(armGeo, skinMat);
        arm.position.y = -0.36;
        arm.castShadow = true;
        armGroup.add(arm);

        if (this.isGoalkeeper) {
          const gloveGeo = new THREE_REF.BoxGeometry(0.18, 0.18, 0.18);
          const glove = new THREE_REF.Mesh(gloveGeo, gloveMat);
          glove.position.y = -0.58;
          armGroup.add(glove);
        }

        this.torso.add(armGroup);
        this.arms.push(armGroup);
      });

      // 5. Pernas e Chuteiras
      this.legs = [];
      [-1, 1].forEach(side => {
        const legGroup = new THREE_REF.Group();
        legGroup.position.set(side * 0.18, -0.14, 0);

        const thighGeo = new THREE_REF.BoxGeometry(0.24, 0.44, 0.24);
        const thigh = new THREE_REF.Mesh(thighGeo, shortsMat);
        thigh.position.y = -0.22;
        legGroup.add(thigh);

        const shinGeo = new THREE_REF.BoxGeometry(0.20, 0.46, 0.20);
        const shin = new THREE_REF.Mesh(shinGeo, socksMat);
        shin.position.y = -0.65;
        shin.castShadow = true;
        legGroup.add(shin);

        const bootGeo = new THREE_REF.BoxGeometry(0.22, 0.14, 0.38);
        const boot = new THREE_REF.Mesh(bootGeo, bootsMat);
        boot.position.set(0, -0.92, 0.08);
        boot.castShadow = true;
        legGroup.add(boot);

        this.hips.add(legGroup);
        this.legs.push(legGroup);
      });

      // Anel visual no gramado quando protege a bola ou intercepta
      const ringGeo = new THREE_REF.RingGeometry(0.65, 0.8, 24);
      const ringMat = new THREE_REF.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE_REF.DoubleSide,
        transparent: true,
        opacity: 0.65
      });
      this.shieldRing = new THREE_REF.Mesh(ringGeo, ringMat);
      this.shieldRing.rotation.x = -Math.PI / 2;
      this.shieldRing.position.y = 0.04;
      this.shieldRing.visible = false;
      this.group.add(this.shieldRing);

      this.group.position.copy(this.position);
      this.scene.add(this.group);
    }

    initIndicator() {
      const shape = new THREE_REF.Shape();
      shape.moveTo(-0.25, 0.35);
      shape.lineTo(0.25, 0.35);
      shape.lineTo(0, 0);
      shape.closePath();

      const geo = new THREE_REF.ShapeGeometry(shape);
      const mat = new THREE_REF.MeshBasicMaterial({
        color: 0x00ff88,
        side: THREE_REF.DoubleSide
      });

      this.indicator = new THREE_REF.Mesh(geo, mat);
      this.indicator.position.y = 2.45;
      this.indicator.visible = false;
      this.group.add(this.indicator);
    }

    setControlled(flag) {
      this.isControlled = flag;
      if (this.indicator) this.indicator.visible = flag;
    }

    getForwardVector() {
      return new THREE_REF.Vector3(Math.cos(this.heading), 0, Math.sin(this.heading));
    }

    update(dt) {
      this.animTime += dt * 6.5;

      if (this.tackleCooldown > 0) {
        this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);
      }

      if (this.stunTimer > 0) {
        this.stunTimer = Math.max(0, this.stunTimer - dt);
      }

      if (this.dribbleTimer > 0) {
        this.dribbleTimer -= dt;
        if (this.dribbleTimer <= 0) this.isDribbling = false;
      }

      if (this.actionTimer > 0) {
        this.actionTimer -= dt;
        if (this.actionTimer <= 0) {
          this.isTackling = false;
          this.isStandingTackle = false;
          this.isShooting = false;
          this.isPassing = false;
          this.isDiving = false;
          this.isSaving = false;
          this.isJumping = false;
          this.isCelebrating = false;
        }
      }

      const currentSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      this.isMoving = currentSpeed > 0.2;

      if (this.isMoving && !this.isTackling && !this.isDiving) {
        const targetAngle = Math.atan2(this.velocity.z, this.velocity.x);
        let diff = targetAngle - this.heading;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        this.heading += diff * Math.min(1.0, dt * 14);

        if (this.isSprinting) {
          this.stats.stamina = Math.max(10, this.stats.stamina - dt * 7);
        } else {
          this.stats.stamina = Math.min(100, this.stats.stamina + dt * 2.5);
        }
      } else if (!this.isMoving) {
        this.stats.stamina = Math.min(100, this.stats.stamina + dt * 5);
      }

      this.position.x += this.velocity.x * dt;
      this.position.z += this.velocity.z * dt;

      // Mantém atletas dentro dos limites jogáveis (com margem lateral para cobrança)
      this.position.x = Math.max(-54.0, Math.min(54.0, this.position.x));
      this.position.z = Math.max(-35.5, Math.min(35.5, this.position.z));

      if (this.group) {
        this.group.position.copy(this.position);
        this.group.rotation.y = -this.heading + Math.PI / 2;
        this.animateBones(currentSpeed, dt);
      }

      if (this.shieldRing) {
        this.shieldRing.visible = this.isShielding || this.isIntercepting;
        this.shieldRing.material.color.setHex(this.isShielding ? 0xfacc15 : 0x38bdf8);
      }

      if (this.indicator && this.indicator.visible) {
        this.indicator.rotation.y += dt * 2.5;
        this.indicator.position.y = 2.45 + Math.sin(this.animTime * 1.5) * 0.08;
      }
    }

    animateBones(speed) {
      if (!this.hips || !this.torso || this.legs.length < 2 || this.arms.length < 2) return;

      // Reset padrão de rotações acumuladas
      this.group.rotation.z = 0;
      this.group.rotation.x = 0;
      this.arms[0].rotation.z = 0;
      this.arms[1].rotation.z = 0;
      this.torso.rotation.y = 0;

      // 1. Carrinho (Slide Tackle)
      if (this.isTackling) {
        this.hips.position.y = 0.42;
        this.legs[0].rotation.x = -1.45;
        this.legs[1].rotation.x = 0.55;
        this.torso.rotation.x = -0.45;
        this.arms[0].rotation.x = -0.5;
        this.arms[1].rotation.x = 0.6;
        return;
      }

      // 2. Dividida em pé (Standing Tackle)
      if (this.isStandingTackle) {
        this.hips.position.y = 0.92;
        this.legs[0].rotation.x = -0.95; // Pé esticado na bola
        this.legs[1].rotation.x = 0.35;
        this.torso.rotation.x = 0.35;
        this.arms[0].rotation.z = 0.45;
        this.arms[1].rotation.z = -0.45;
        return;
      }

      // 3. Salto do Goleiro (GK Dive)
      if (this.isDiving) {
        this.hips.position.y = this.saveType === 'high' ? 1.35 : 0.72;
        this.group.rotation.z = this.teamId === 0 ? 1.25 : -1.25;
        this.arms[0].rotation.z = -1.6;
        this.arms[1].rotation.z = 1.6;
        this.legs[0].rotation.x = 0.2;
        this.legs[1].rotation.x = -0.2;
        return;
      }

      // 4. Defesa com as mãos / pés parado
      if (this.isSaving) {
        this.hips.position.y = 0.98;
        if (this.saveType === 'feet') {
          this.legs[0].rotation.x = -0.85;
          this.legs[1].rotation.x = 0.2;
        } else {
          this.arms[0].rotation.x = -1.5;
          this.arms[1].rotation.x = -1.5;
        }
        return;
      }

      // 5. Disputa aérea / Cabeceio
      if (this.isJumping) {
        const jumpHeight = Math.sin((this.actionTimer / 0.55) * Math.PI) * 0.85;
        this.hips.position.y = 1.05 + Math.max(0, jumpHeight);
        this.torso.rotation.x = 0.35;
        this.arms[0].rotation.z = 0.8;
        this.arms[1].rotation.z = -0.8;
        this.legs[0].rotation.x = 0.35;
        this.legs[1].rotation.x = -0.35;
        return;
      }

      // 6. Chute / Passe
      if (this.isShooting) {
        this.hips.position.y = 1.02;
        this.legs[0].rotation.x = -1.25;
        this.legs[1].rotation.x = 0.65;
        this.torso.rotation.x = 0.3;
        this.arms[0].rotation.x = 0.5;
        this.arms[1].rotation.x = -0.7;
        return;
      }

      if (this.isPassing) {
        this.hips.position.y = 1.03;
        this.legs[0].rotation.x = -0.75;
        this.legs[1].rotation.x = 0.25;
        this.torso.rotation.x = 0.15;
        return;
      }

      // 7. Comemoração de Gol
      if (this.isCelebrating) {
        const bounce = Math.abs(Math.sin(this.animTime * 1.4)) * 0.35;
        this.hips.position.y = 1.05 + bounce;
        this.arms[0].rotation.x = -2.4;
        this.arms[1].rotation.x = -2.4;
        this.legs[0].rotation.x = Math.sin(this.animTime * 2) * 0.5;
        this.legs[1].rotation.x = -Math.sin(this.animTime * 2) * 0.5;
        return;
      }

      // 8. Drible (finta de corpo rápida)
      if (this.isDribbling) {
        this.hips.position.y = 0.96;
        this.torso.rotation.y = this.dribbleSide * 0.35;
        this.torso.rotation.x = 0.22;
        const step = Math.sin(this.animTime * 4.5) * 0.6;
        this.legs[0].rotation.x = step;
        this.legs[1].rotation.x = -step;
        this.arms[0].rotation.z = 0.5;
        this.arms[1].rotation.z = -0.5;
        return;
      }

      // 9. Proteger a bola (Shielding) / Interceptação
      if (this.isShielding || this.isIntercepting) {
        this.hips.position.y = 0.94;
        this.torso.rotation.x = 0.18;
        this.arms[0].rotation.z = 0.7;
        this.arms[1].rotation.z = -0.7;
        const step = speed > 0.3 ? Math.sin(this.animTime * speed * 1.2) * 0.45 : 0;
        this.legs[0].rotation.x = step;
        this.legs[1].rotation.x = -step;
        return;
      }

      // 10. Caminhada vs Corrida vs Sprint
      this.hips.position.y = 1.05;
      if (speed > 0.3) {
        const isWalking = speed < 4.0;
        const freq = isWalking ? speed * 1.1 : speed * 1.6;
        const strideAmp = isWalking ? 0.42 : (this.isSprinting ? 0.9 : 0.72);
        const legStride = Math.sin(this.animTime * freq) * strideAmp;
        const armSwing = Math.cos(this.animTime * freq) * (strideAmp * 0.85);

        this.legs[0].rotation.x = legStride;
        this.legs[1].rotation.x = -legStride;
        this.arms[0].rotation.x = -armSwing;
        this.arms[1].rotation.x = armSwing;
        this.torso.rotation.x = Math.min(0.30, speed * 0.032);
      } else {
        const breath = Math.sin(this.animTime * 0.5) * 0.04;
        this.legs[0].rotation.x = 0;
        this.legs[1].rotation.x = 0;
        this.arms[0].rotation.x = breath;
        this.arms[1].rotation.x = -breath;
        this.torso.rotation.x = 0;
        this.torso.position.y = 0.45 + breath * 0.5;
      }
    }

    // Dividida em pé (Standing Tackle)
    performStandingTackle() {
      if (this.isTackling || this.isStandingTackle || this.tackleCooldown > 0) return false;
      this.isStandingTackle = true;
      this.actionTimer = 0.35;
      this.tackleCooldown = 0.55;
      const fwd = this.getForwardVector();
      this.velocity.x = fwd.x * 8.5;
      this.velocity.z = fwd.z * 8.5;
      if (typeof window !== 'undefined' && window.AudioManager) window.AudioManager.playTackle();
      return true;
    }

    // Carrinho (Slide Tackle)
    performSlideTackle() {
      if (this.isTackling || this.isStandingTackle || this.tackleCooldown > 0) return false;
      this.isTackling = true;
      this.actionTimer = 0.62;
      this.tackleCooldown = 0.9;
      const fwd = this.getForwardVector();
      this.velocity.x = fwd.x * 13.5;
      this.velocity.z = fwd.z * 13.5;
      if (typeof window !== 'undefined' && window.AudioManager) window.AudioManager.playTackle();
      return true;
    }

    // Compatibilidade com código legado
    performTackle() {
      return this.performSlideTackle();
    }

    performDribble(side = 1) {
      this.isDribbling = true;
      this.dribbleTimer = 0.42;
      this.dribbleSide = side >= 0 ? 1 : -1;
      // Mudança lateral suave sem teleporte
      const right = new THREE_REF.Vector3(-Math.sin(this.heading), 0, Math.cos(this.heading));
      this.velocity.x += right.x * this.dribbleSide * 4.5;
      this.velocity.z += right.z * this.dribbleSide * 4.5;
    }

    setShielding(flag) {
      this.isShielding = !!flag;
    }

    setIntercepting(flag) {
      this.isIntercepting = !!flag;
    }

    performShoot() {
      this.isShooting = true;
      this.actionTimer = 0.35;
    }

    performPass() {
      this.isPassing = true;
      this.actionTimer = 0.25;
    }

    performHeader() {
      this.isJumping = true;
      this.actionTimer = 0.55;
    }

    performCelebration() {
      this.isCelebrating = true;
      this.actionTimer = 4.0;
    }

    dive(directionZ, saveType = 'hands') {
      this.isDiving = true;
      this.saveType = saveType;
      this.actionTimer = 0.78;
      this.velocity.z = directionZ * 9.5;
    }

    performSave(saveType = 'hands') {
      this.isSaving = true;
      this.saveType = saveType;
      this.actionTimer = 0.45;
    }

    destroy() {
      if (this.scene && this.group) {
        this.scene.remove(this.group);
      }
    }
  }

  if (typeof window !== 'undefined') window.Player = Player;
  if (typeof module !== 'undefined' && module.exports) module.exports = Player;
})(typeof window !== 'undefined' ? window : globalThis);

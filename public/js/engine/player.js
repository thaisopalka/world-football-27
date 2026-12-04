// SOCCER STARS 2027 - PRIME 3D Player, Dance Celebrations & 3D Referee Engine
// Articulações 3D, uniformes realistas, dancinhas de comemoração, cartões amarelo/vermelho e Juiz 3D em campo!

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
      this.danceStyle = config.dance || 'samba';

      this.stats = {
        speed: config.speed || 85,
        shooting: config.shooting || 82,
        passing: config.passing || 82,
        defense: config.defense || 78,
        stamina: 100
      };

      // Disciplina (Cartões e Expulsão)
      this.yellowCards = 0;
      this.isExpelled = false;

      this.position = new THREE_REF.Vector3(config.x || 0, 0, config.z || 0);
      this.homePos = new THREE_REF.Vector3(config.x || 0, 0, config.z || 0);
      this.velocity = new THREE_REF.Vector3(0, 0, 0);
      this.heading = config.teamId === 0 ? 0 : Math.PI;

      this.isControlled = false;
      this.isMoving = false;
      this.isSprinting = false;
      this.isDribbling = false;
      this.isShielding = false;
      this.isIntercepting = false;
      this.isPressing = false;

      this.isTackling = false;
      this.isStandingTackle = false;
      this.isShooting = false;
      this.isPassing = false;
      this.isDiving = false;
      this.isSaving = false;
      this.saveType = 'hands';
      this.isJumping = false;
      this.isCelebrating = false;
      this.isSkillMove = false;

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
        baseColor: this.teamId === 0 ? '#facc15' : '#38bdf8',
        pattern: 'solid',
        shortsColor: '#ffffff'
      };

      if (this.isGoalkeeper) {
        ctx.fillStyle = this.teamId === 0 ? '#10b981' : '#f97316';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 256, 24);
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
        ctx.fillStyle = colors.baseColor || '#ffffff';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = colors.secondary ? '#' + colors.secondary.toString(16).padStart(6, '0') : '#cc0000';
        ctx.fillRect(0, 88, 256, 30);
        ctx.fillStyle = colors.baseColor === '#111111' || colors.baseColor === '#0f172a' ? '#ffffff' : '#111111';
        ctx.fillRect(0, 118, 256, 18);
      } else {
        ctx.fillStyle = colors.baseColor || '#ffffff';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = colors.secondary ? '#' + colors.secondary.toString(16).padStart(6, '0') : '#facc15';
        ctx.fillRect(0, 0, 256, 26);
      }

      // Escudo estilizado no peito e número nas costas
      ctx.fillStyle = (colors.baseColor === '#ffffff' || colors.baseColor === '#f8fafc' || colors.baseColor === '#facc15') ? '#0f172a' : '#ffffff';
      ctx.font = 'bold 74px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 5;
      ctx.fillText(String(this.number), 128, 146);

      return new THREE_REF.CanvasTexture(canvas);
    }

    initMesh() {
      this.group = new THREE_REF.Group();

      // Variação natural de tom de pele e cabelo por jogador para evitar clones idênticos
      const nameHash = (this.name || 'A').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const skinPalette = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0x6f4325];
      const hairPalette = [0x18181b, 0x27272a, 0x451a03, 0x713f12, 0xd97706];
      const skinMat = new THREE_REF.MeshStandardMaterial({ color: skinPalette[nameHash % skinPalette.length], roughness: 0.5 });
      const hairMat = new THREE_REF.MeshStandardMaterial({ color: hairPalette[(nameHash * 3) % hairPalette.length], roughness: 0.78 });

      const jerseyTex = this.createJerseyTexture();
      const jerseyMat = new THREE_REF.MeshStandardMaterial({ map: jerseyTex, roughness: 0.52, metalness: 0.05 });

      const shortsColor = this.isGoalkeeper ? 0x064e3b : (this.teamData?.colors?.shortsColor || 0xffffff);
      const shortsMat = new THREE_REF.MeshStandardMaterial({ color: shortsColor, roughness: 0.6 });

      const socksColor = this.isGoalkeeper ? 0x10b981 : (this.teamData?.colors?.socks || 0xffffff);
      const socksMat = new THREE_REF.MeshStandardMaterial({ color: socksColor, roughness: 0.6 });

      const bootsMat = new THREE_REF.MeshStandardMaterial({
        color: this.isStar ? 0xfacc15 : (this.teamId === 0 ? 0x00ff88 : 0x38bdf8),
        roughness: 0.22,
        metalness: 0.35
      });

      const gloveMat = new THREE_REF.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 });

      // Sombra de contato suave sob os pés (dá profundidade pro em qualquer celular)
      const shadowDisc = new THREE_REF.Mesh(
        new THREE_REF.CircleGeometry(0.46, 16),
        new THREE_REF.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.42 })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.03;
      this.group.add(shadowDisc);

      const hipsGeo = new THREE_REF.CylinderGeometry(0.24, 0.25, 0.26, 12);
      this.hips = new THREE_REF.Mesh(hipsGeo, shortsMat);
      this.hips.position.y = 1.05;
      this.hips.castShadow = true;
      this.group.add(this.hips);

      // Tronco atlético arredondado (peitoral mais largo que a cintura)
      const torsoGeo = new THREE_REF.CylinderGeometry(0.29, 0.23, 0.66, 12);
      this.torso = new THREE_REF.Mesh(torsoGeo, jerseyMat);
      this.torso.position.y = 0.45;
      this.torso.castShadow = true;
      this.hips.add(this.torso);

      // Pescoço + Cabeça com feições estilizadas
      const neck = new THREE_REF.Mesh(new THREE_REF.CylinderGeometry(0.08, 0.09, 0.14, 10), skinMat);
      neck.position.y = 0.36;
      this.torso.add(neck);

      const headGeo = new THREE_REF.SphereGeometry(0.21, 18, 18);
      this.head = new THREE_REF.Mesh(headGeo, skinMat);
      this.head.position.y = 0.54;
      this.head.castShadow = true;
      this.torso.add(this.head);

      const hairGeo = new THREE_REF.SphereGeometry(0.22, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2.0);
      const hair = new THREE_REF.Mesh(hairGeo, hairMat);
      hair.position.y = 0.03;
      this.head.add(hair);

      this.arms = [];
      [-1, 1].forEach(side => {
        const armGroup = new THREE_REF.Group();
        armGroup.position.set(side * 0.34, 0.26, 0);

        const shoulder = new THREE_REF.Mesh(new THREE_REF.SphereGeometry(0.11, 10, 10), jerseyMat);
        armGroup.add(shoulder);

        const sleeve = new THREE_REF.Mesh(new THREE_REF.CylinderGeometry(0.09, 0.08, 0.22, 10), jerseyMat);
        sleeve.position.y = -0.11;
        armGroup.add(sleeve);

        const arm = new THREE_REF.Mesh(new THREE_REF.CylinderGeometry(0.068, 0.058, 0.42, 10), skinMat);
        arm.position.y = -0.36;
        arm.castShadow = true;
        armGroup.add(arm);

        if (this.isGoalkeeper) {
          const glove = new THREE_REF.Mesh(new THREE_REF.SphereGeometry(0.11, 10, 10), gloveMat);
          glove.scale.set(1.0, 1.25, 0.75);
          glove.position.y = -0.58;
          armGroup.add(glove);
        }

        this.torso.add(armGroup);
        this.arms.push(armGroup);
      });

      this.legs = [];
      [-1, 1].forEach(side => {
        const legGroup = new THREE_REF.Group();
        legGroup.position.set(side * 0.16, -0.14, 0);

        const thigh = new THREE_REF.Mesh(new THREE_REF.CylinderGeometry(0.125, 0.105, 0.44, 10), shortsMat);
        thigh.position.y = -0.22;
        legGroup.add(thigh);

        const knee = new THREE_REF.Mesh(new THREE_REF.SphereGeometry(0.095, 8, 8), skinMat);
        knee.position.y = -0.44;
        legGroup.add(knee);

        const shin = new THREE_REF.Mesh(new THREE_REF.CylinderGeometry(0.095, 0.078, 0.44, 10), socksMat);
        shin.position.y = -0.66;
        shin.castShadow = true;
        legGroup.add(shin);

        const boot = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(0.18, 0.13, 0.36), bootsMat);
        boot.position.set(0, -0.92, 0.08);
        boot.castShadow = true;
        legGroup.add(boot);

        this.hips.add(legGroup);
        this.legs.push(legGroup);
      });

      const ringGeo = new THREE_REF.RingGeometry(0.62, 0.86, 28);
      const ringMat = new THREE_REF.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE_REF.DoubleSide,
        transparent: true,
        opacity: 0.78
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
      shape.moveTo(-0.30, 0.42);
      shape.lineTo(0.30, 0.42);
      shape.lineTo(0, 0);
      shape.closePath();

      const color = this.teamId === 0 ? 0x00ff88 : 0x38bdf8;
      const mat = new THREE_REF.MeshBasicMaterial({ color, side: THREE_REF.DoubleSide });
      this.indicator = new THREE_REF.Mesh(new THREE_REF.ShapeGeometry(shape), mat);
      this.indicator.position.y = 2.52;
      this.indicator.visible = false;
      this.group.add(this.indicator);
    }

    setControlled(flag) {
      this.isControlled = flag;
      if (this.indicator) this.indicator.visible = flag;
    }

    expel() {
      this.isExpelled = true;
      this.isControlled = false;
      this.velocity.set(0, 0, 0);
      if (this.indicator) this.indicator.visible = false;
      if (this.group) this.group.visible = false;
    }

    getForwardVector() {
      return new THREE_REF.Vector3(Math.cos(this.heading), 0, Math.sin(this.heading));
    }

    update(dt) {
      if (this.isExpelled) return;
      this.animTime += dt * 6.5;

      if (this.tackleCooldown > 0) this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);
      if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);

      if (this.dribbleTimer > 0) {
        this.dribbleTimer -= dt;
        if (this.dribbleTimer <= 0) {
          this.isDribbling = false;
          this.isSkillMove = false;
        }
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
        this.heading += diff * Math.min(1.0, dt * 15);

        if (this.isSprinting) {
          this.stats.stamina = Math.max(10, this.stats.stamina - dt * 6.5);
        } else {
          this.stats.stamina = Math.min(100, this.stats.stamina + dt * 2.5);
        }
      } else if (!this.isMoving) {
        this.stats.stamina = Math.min(100, this.stats.stamina + dt * 5);
      }

      this.position.x += this.velocity.x * dt;
      this.position.z += this.velocity.z * dt;

      this.position.x = Math.max(-54.0, Math.min(54.0, this.position.x));
      this.position.z = Math.max(-35.5, Math.min(35.5, this.position.z));

      if (this.group) {
        this.group.position.copy(this.position);
        this.group.rotation.y = -this.heading + Math.PI / 2;
        this.animateBones(currentSpeed);
      }

      if (this.shieldRing) {
        this.shieldRing.visible = this.isShielding || this.isIntercepting || this.isControlled;
        if (this.isShielding) this.shieldRing.material.color.setHex(0xfacc15);
        else if (this.isIntercepting) this.shieldRing.material.color.setHex(0x38bdf8);
        else this.shieldRing.material.color.setHex(this.teamId === 0 ? 0x00ff88 : 0x38bdf8);
      }

      if (this.indicator && this.indicator.visible) {
        this.indicator.rotation.y += dt * 2.8;
        this.indicator.position.y = 2.52 + Math.sin(this.animTime * 1.5) * 0.08;
      }
    }

    animateBones(speed) {
      if (!this.hips || !this.torso || this.legs.length < 2 || this.arms.length < 2) return;

      this.group.rotation.z = 0;
      this.group.rotation.x = 0;
      this.arms[0].rotation.z = 0;
      this.arms[1].rotation.z = 0;
      this.torso.rotation.y = 0;

      if (this.isTackling) {
        this.hips.position.y = 0.42;
        this.legs[0].rotation.x = -1.45;
        this.legs[1].rotation.x = 0.55;
        this.torso.rotation.x = -0.45;
        this.arms[0].rotation.x = -0.5;
        this.arms[1].rotation.x = 0.6;
        return;
      }

      if (this.isStandingTackle) {
        this.hips.position.y = 0.92;
        this.legs[0].rotation.x = -0.95;
        this.legs[1].rotation.x = 0.35;
        this.torso.rotation.x = 0.35;
        this.arms[0].rotation.z = 0.45;
        this.arms[1].rotation.z = -0.45;
        return;
      }

      if (this.isDiving) {
        this.hips.position.y = this.saveType === 'high' ? 1.35 : 0.72;
        this.group.rotation.z = this.teamId === 0 ? 1.25 : -1.25;
        this.arms[0].rotation.z = -1.6;
        this.arms[1].rotation.z = 1.6;
        return;
      }

      if (this.isSaving) {
        this.hips.position.y = 0.98;
        if (this.saveType === 'feet') {
          this.legs[0].rotation.x = -0.85;
          this.legs[1].rotation.x = 0.2;
        } else if (this.saveType === 'catch') {
          // Braços fechados encaixando a bola firme junto ao peito
          this.torso.rotation.x = 0.18;
          this.arms[0].rotation.x = -1.25;
          this.arms[1].rotation.x = -1.25;
          this.arms[0].rotation.z = -0.45;
          this.arms[1].rotation.z = 0.45;
        } else {
          this.arms[0].rotation.x = -1.5;
          this.arms[1].rotation.x = -1.5;
        }
        return;
      }

      if (this.isJumping) {
        const jumpHeight = Math.sin((this.actionTimer / 0.55) * Math.PI) * 0.85;
        this.hips.position.y = 1.05 + Math.max(0, jumpHeight);
        this.torso.rotation.x = 0.35;
        this.arms[0].rotation.z = 0.8;
        this.arms[1].rotation.z = -0.8;
        return;
      }

      if (this.isShooting) {
        this.hips.position.y = 1.02;
        this.legs[0].rotation.x = -1.25;
        this.legs[1].rotation.x = 0.65;
        this.torso.rotation.x = 0.3;
        return;
      }

      if (this.isPassing) {
        this.hips.position.y = 1.03;
        this.legs[0].rotation.x = -0.75;
        this.legs[1].rotation.x = 0.25;
        this.torso.rotation.x = 0.15;
        return;
      }

      // Dancinhas de Comemoração nos Gols!
      if (this.isCelebrating) {
        const t = this.animTime * 1.8;
        if (this.danceStyle === 'siuuu') {
          this.hips.position.y = 1.05 + Math.abs(Math.sin(t)) * 0.65;
          this.arms[0].rotation.z = 1.1;
          this.arms[1].rotation.z = -1.1;
          this.legs[0].rotation.x = 0.3;
          this.legs[1].rotation.x = -0.3;
        } else if (this.danceStyle === 'robot') {
          this.hips.position.y = 1.05;
          this.torso.rotation.y = Math.round(Math.sin(t * 2)) * 0.45;
          this.arms[0].rotation.x = Math.round(Math.cos(t * 2)) * 1.3;
          this.arms[1].rotation.x = -Math.round(Math.cos(t * 2)) * 1.3;
        } else if (this.danceStyle === 'airplane') {
          this.hips.position.y = 1.05 + Math.abs(Math.sin(t * 2)) * 0.25;
          this.arms[0].rotation.z = 1.4;
          this.arms[1].rotation.z = -1.4;
          this.torso.rotation.x = 0.28;
          this.legs[0].rotation.x = Math.sin(t * 2.5) * 0.7;
          this.legs[1].rotation.x = -Math.sin(t * 2.5) * 0.7;
        } else if (this.danceStyle === 'griddy') {
          this.hips.position.y = 1.0 + Math.abs(Math.sin(t * 2.2)) * 0.35;
          this.arms[0].rotation.x = -1.4 + Math.sin(t * 3) * 0.4;
          this.arms[1].rotation.x = -1.4 - Math.sin(t * 3) * 0.4;
          this.legs[0].rotation.x = Math.sin(t * 3) * 0.8;
          this.legs[1].rotation.x = -Math.sin(t * 3) * 0.8;
        } else {
          // Samba / Heart celebration
          this.hips.position.y = 1.05 + Math.abs(Math.sin(t * 1.6)) * 0.3;
          this.torso.rotation.y = Math.sin(t * 2) * 0.4;
          this.arms[0].rotation.x = -2.1 + Math.sin(t * 2) * 0.5;
          this.arms[1].rotation.x = -2.1 - Math.sin(t * 2) * 0.5;
          this.legs[0].rotation.x = Math.sin(t * 2.4) * 0.55;
          this.legs[1].rotation.x = -Math.sin(t * 2.4) * 0.55;
        }
        return;
      }

      if (this.isDribbling || this.isSkillMove) {
        this.hips.position.y = 0.96;
        this.torso.rotation.y = this.dribbleSide * 0.4;
        this.torso.rotation.x = 0.22;
        if (this.isSkillMove) this.group.rotation.y += this.animTime * 0.6;
        const step = Math.sin(this.animTime * 4.5) * 0.6;
        this.legs[0].rotation.x = step;
        this.legs[1].rotation.x = -step;
        return;
      }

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

      this.hips.position.y = 1.05;
      if (speed > 0.3) {
        const isWalking = speed < 4.0;
        const freq = isWalking ? speed * 1.1 : speed * 1.6;
        const strideAmp = isWalking ? 0.42 : (this.isSprinting ? 0.92 : 0.72);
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

    performTackle() { return this.performSlideTackle(); }

    performDribble(side = 1) {
      this.isDribbling = true;
      this.dribbleTimer = 0.42;
      this.dribbleSide = side >= 0 ? 1 : -1;
      const right = new THREE_REF.Vector3(-Math.sin(this.heading), 0, Math.cos(this.heading));
      this.velocity.x += right.x * this.dribbleSide * 4.5;
      this.velocity.z += right.z * this.dribbleSide * 4.5;
    }

    performSkillMove() {
      this.isDribbling = true;
      this.isSkillMove = true;
      this.dribbleTimer = 0.55;
      const fwd = this.getForwardVector();
      this.velocity.x += fwd.x * 4.0;
      this.velocity.z += fwd.z * 4.0;
    }

    setShielding(flag) { this.isShielding = !!flag; }
    setIntercepting(flag) { this.isIntercepting = !!flag; }
    performShoot() { this.isShooting = true; this.actionTimer = 0.35; }
    performPass() { this.isPassing = true; this.actionTimer = 0.25; }
    performHeader() { this.isJumping = true; this.actionTimer = 0.55; }

    performCelebration(style = null) {
      if (style) this.danceStyle = style;
      this.isCelebrating = true;
      this.actionTimer = 4.2;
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
      if (this.scene && this.group) this.scene.remove(this.group);
    }
  }

  /**
   * ÁRBITRO 3D EM CAMPO (Juiz com funções reais + Cartão Amarelo, Vermelho e Cartão de Crédito nos pênaltis!)
   */
  class Referee {
    constructor(scene) {
      this.scene = scene;
      this.position = new THREE_REF.Vector3(0, 0, -10);
      this.heading = Math.PI / 2;
      this.cardTimer = 0;
      this.cardType = 'yellow'; // 'yellow' | 'red' | 'credit'
      this.group = null;
      this.rightArm = null;
      this.cardMesh = null;

      if (this.scene && typeof document !== 'undefined') {
        this.initMesh();
      }
    }

    initMesh() {
      this.group = new THREE_REF.Group();
      const skinMat = new THREE_REF.MeshStandardMaterial({ color: 0xdfb190, roughness: 0.6 });
      const shirtMat = new THREE_REF.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
      const neonMat = new THREE_REF.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

      const torso = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(0.56, 0.62, 0.32), shirtMat);
      torso.position.y = 1.45;
      torso.castShadow = true;
      this.group.add(torso);

      // Gola amarela de árbitro
      const collar = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(0.58, 0.12, 0.34), neonMat);
      collar.position.y = 0.28;
      torso.add(collar);

      const head = new THREE_REF.Mesh(new THREE_REF.SphereGeometry(0.19, 12, 12), skinMat);
      head.position.y = 0.48;
      torso.add(head);

      const legs = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(0.45, 0.9, 0.25), shirtMat);
      legs.position.y = 0.65;
      this.group.add(legs);

      this.rightArm = new THREE_REF.Group();
      this.rightArm.position.set(0.36, 0.24, 0);
      const arm = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(0.14, 0.48, 0.14), skinMat);
      arm.position.y = -0.24;
      this.rightArm.add(arm);

      this.cardMesh = new THREE_REF.Mesh(
        new THREE_REF.BoxGeometry(0.24, 0.34, 0.04),
        new THREE_REF.MeshBasicMaterial({ color: 0xfacc15 })
      );
      this.cardMesh.position.set(0, -0.55, 0.05);
      this.cardMesh.visible = false;
      this.rightArm.add(this.cardMesh);

      torso.add(this.rightArm);
      this.group.position.copy(this.position);
      this.scene.add(this.group);
    }

    showCard(type = 'yellow', targetPos = null) {
      this.cardType = type;
      this.cardTimer = 3.0;
      if (targetPos) {
        this.position.x = targetPos.x;
        this.position.z = Math.max(-30, targetPos.z - 2.2);
      }
      if (this.cardMesh) {
        const color = type === 'red' ? 0xef4444 : (type === 'credit' ? 0x38bdf8 : 0xfacc15);
        this.cardMesh.material.color.setHex(color);
        this.cardMesh.visible = true;
      }
    }

    update(dt, ballPos) {
      if (this.cardTimer > 0) {
        this.cardTimer -= dt;
        if (this.rightArm) this.rightArm.rotation.x = -2.8;
        if (this.cardTimer <= 0 && this.cardMesh) {
          this.cardMesh.visible = false;
        }
      } else {
        if (this.rightArm) this.rightArm.rotation.x = 0;
        // Acompanha a jogada mantendo ~10m de distância lateral
        const targetX = ballPos.x * 0.85;
        const targetZ = Math.max(-28, Math.min(28, ballPos.z - 9.5));
        this.position.x += (targetX - this.position.x) * Math.min(1, dt * 2.2);
        this.position.z += (targetZ - this.position.z) * Math.min(1, dt * 2.2);
      }

      const dx = ballPos.x - this.position.x;
      const dz = ballPos.z - this.position.z;
      this.heading = Math.atan2(dz, dx);

      if (this.group) {
        this.group.position.copy(this.position);
        this.group.rotation.y = -this.heading + Math.PI / 2;
      }
    }
  }

  if (typeof window !== 'undefined') {
    window.Player = Player;
    window.Referee = Referee;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Player;
    module.exports.Referee = Referee;
  }
})(typeof window !== 'undefined' ? window : globalThis);

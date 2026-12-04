// WORLD FOOTBALL 27 - PRIME 3D Ball Physics Engine
// Física realista de futebol, Super Chute, espirro lateral na dividida, colisão com jogadores e detecção de linhas

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

  class Ball {
    constructor(scene) {
      this.scene = scene;
      this.radius = 0.22;
      this.position = new THREE_REF.Vector3(0, this.radius, 0);
      this.velocity = new THREE_REF.Vector3(0, 0, 0);
      this.angularVelocity = new THREE_REF.Vector3(0, 0, 0);
      this.lastOwner = null;
      this.lastTouchTeam = null;
      this.currentOwner = null;
      this.isFree = true;
      this.isInGoal = false;

      // Controle de bola solta (essencial para Dividida e Defesa de Goleiro)
      this.freeBallTimer = 0;
      this.lastTackledPlayer = null;
      this.lastTackledLockTimer = 0;

      // Estados do Modo Power Shot
      this.isPowerShot = false;
      this.powerTrailTimer = 0;
      this.shotSpeedKmh = 0;

      // Constantes físicas ajustadas para rolagem e quique realistas
      this.gravity = -18.5;
      this.groundFriction = 0.988;
      this.airResistance = 0.996;
      this.restitution = 0.62;

      // Limites oficiais do campo
      this.halfLength = 52.5;
      this.halfWidth = 34.0;
      this.goalHalfWidth = 3.66;
      this.goalHeight = 2.44;

      this.mesh = null;
      this.shadowMesh = null;
      this.trailPoints = null;
      this.trailHistory = [];

      if (this.scene && typeof document !== 'undefined') {
        this.initMesh();
        this.initShadow();
        this.initPowerParticles();
      }
    }

    initMesh() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 512);

      ctx.fillStyle = '#0f172a';
      const drawHex = (cx, cy, r) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const x = cx + r * Math.cos(a);
          const y = cy + r * Math.sin(a);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 4;
        ctx.stroke();
      };

      drawHex(256, 256, 70);
      drawHex(100, 100, 55);
      drawHex(412, 100, 55);
      drawHex(100, 412, 55);
      drawHex(412, 412, 55);

      const texture = new THREE_REF.CanvasTexture(canvas);
      const geo = new THREE_REF.SphereGeometry(this.radius, 32, 32);
      const mat = new THREE_REF.MeshStandardMaterial({
        map: texture,
        roughness: 0.3,
        metalness: 0.15
      });

      this.mesh = new THREE_REF.Mesh(geo, mat);
      this.mesh.castShadow = true;
      this.mesh.position.copy(this.position);
      this.scene.add(this.mesh);
    }

    initShadow() {
      const shadowGeo = new THREE_REF.PlaneGeometry(this.radius * 2.2, this.radius * 2.2);
      const shadowMat = new THREE_REF.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.45
      });
      this.shadowMesh = new THREE_REF.Mesh(shadowGeo, shadowMat);
      this.shadowMesh.rotation.x = -Math.PI / 2;
      this.shadowMesh.position.y = 0.02;
      this.scene.add(this.shadowMesh);
    }

    initPowerParticles() {
      const particleCount = 60;
      const geo = new THREE_REF.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = 0;
        positions[i * 3 + 1] = -100;
        positions[i * 3 + 2] = 0;

        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = i % 2 === 0 ? 0.8 : 0.2;
        colors[i * 3 + 2] = i % 2 === 0 ? 0.0 : 0.8;
      }

      geo.setAttribute('position', new THREE_REF.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE_REF.BufferAttribute(colors, 3));

      const mat = new THREE_REF.PointsMaterial({
        size: 0.55,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE_REF.AdditiveBlending
      });

      this.trailPoints = new THREE_REF.Points(geo, mat);
      this.trailPoints.frustumCulled = false;
      this.scene.add(this.trailPoints);
      this.trailHistory = [];
    }

    setOwner(player) {
      this.currentOwner = player;
      if (player) {
        this.lastOwner = player;
        this.lastTouchTeam = player.teamId;
        this.isFree = false;
        this.isPowerShot = false;
      } else {
        this.isFree = true;
      }
    }

    kick(dir, power, lift = 0.25, curve = 0, isPowerShot = false, shooter = null) {
      if (shooter) {
        this.lastOwner = shooter;
        this.lastTouchTeam = shooter.teamId;
      }
      this.currentOwner = null;
      this.isFree = true;
      this.freeBallTimer = 0.14;
      this.isPowerShot = isPowerShot;

      const shootDir = dir.clone();
      shootDir.y = 0;
      if (shootDir.length() < 0.001) shootDir.set(1, 0, 0);
      shootDir.normalize();

      const baseSpeed = isPowerShot ? 44 : 33;
      const speed = Math.min(48, Math.max(10, power * baseSpeed));

      this.velocity.x = shootDir.x * speed;
      this.velocity.z = shootDir.z * speed;
      this.velocity.y = Math.max(0.4, lift * speed * 0.42);

      this.angularVelocity.y = curve * 18;
      this.shotSpeedKmh = Math.round(speed * 3.6);

      if (isPowerShot) {
        this.powerTrailTimer = 1.8;
        if (typeof window !== 'undefined' && window.AudioManager) {
          window.AudioManager.playPowerShotBlast();
        }
        if (typeof document !== 'undefined') {
          const speedBanner = document.getElementById('shot-speed-banner');
          if (speedBanner) {
            speedBanner.textContent = `⚡ SUPER CHUTE: ${this.shotSpeedKmh} KM/H!`;
            speedBanner.classList.add('show');
            setTimeout(() => speedBanner.classList.remove('show'), 2800);
          }
        }
      } else if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playKick(power);
      }
    }

    pass(targetPos, speedMultiplier = 1.0, loft = false, passer = null) {
      if (passer) {
        this.lastOwner = passer;
        this.lastTouchTeam = passer.teamId;
      }
      this.currentOwner = null;
      this.isFree = true;
      this.freeBallTimer = 0.14;
      this.isPowerShot = false;

      const toTarget = targetPos.clone().sub(this.position);
      toTarget.y = 0;
      const dist = toTarget.length();
      if (dist < 0.01) toTarget.set(1, 0, 0);
      else toTarget.normalize();

      const baseSpeed = loft ? Math.max(19, dist * 1.25) : Math.max(15, dist * 1.75);
      const speed = Math.min(36, baseSpeed * speedMultiplier);

      this.velocity.x = toTarget.x * speed;
      this.velocity.z = toTarget.z * speed;
      this.velocity.y = loft ? Math.min(9.5, 4.5 + dist * 0.14) : (dist > 18 ? 3.5 : 0.8);

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playKick(loft ? 0.8 : 0.55);
      }
    }

    /**
     * MECÂNICA DA DIVIDIDA (PRIORIDADE MÁXIMA):
     * Faz a bola espirrar lateralmente para fora dos pés do adversário com impulso lateral real,
     * velocidade inicial adequada, perda imediata de posse e trava temporária para disputa justa.
     */
    spillLateral(tackler, carrier, isSlide = false) {
      this.lastTackledPlayer = carrier || this.currentOwner;
      this.lastTackledLockTimer = isSlide ? 0.75 : 0.58;

      this.currentOwner = null;
      this.isFree = true;
      this.freeBallTimer = isSlide ? 0.42 : 0.36;
      this.isPowerShot = false;

      if (tackler) {
        this.lastOwner = tackler;
        this.lastTouchTeam = tackler.teamId;
      }

      // Calcula vetor relativo do desarmador em relação ao adversário
      const dx = this.position.x - tackler.position.x;
      const dz = this.position.z - tackler.position.z;
      const approach = new THREE_REF.Vector3(dx, 0, dz);
      if (approach.length() < 0.05) {
        const fwd = tackler.getForwardVector();
        approach.set(fwd.x, 0, fwd.z);
      }
      approach.normalize();

      // Vetor perpendicular (lateral) ao eixo do contato
      const perp = new THREE_REF.Vector3(-approach.z, 0, approach.x);

      // Escolhe o lado lateral para onde o pé do desarmador empurra a bola (evitando sair pelo mesmo lado de trás)
      const carrierFwd = carrier ? carrier.getForwardVector() : new THREE_REF.Vector3(1, 0, 0);
      const crossY = tackler.getForwardVector().x * carrierFwd.z - tackler.getForwardVector().z * carrierFwd.x;
      const sideSign = crossY >= 0 ? 1 : -1;

      // Vetor final: forte componente lateral (82%) + leve avanço diagonal (45%)
      const spillDir = new THREE_REF.Vector3(
        perp.x * sideSign * 0.88 + approach.x * 0.47,
        0,
        perp.z * sideSign * 0.88 + approach.z * 0.47
      ).normalize();

      // Desloca levemente a bola para fora dos pés do adversário para separação visual imediata
      this.position.x += spillDir.x * 0.75;
      this.position.z += spillDir.z * 0.75;
      this.position.y = this.radius + 0.08;

      const spillSpeed = isSlide ? 14.5 : 11.8;
      this.velocity.x = spillDir.x * spillSpeed;
      this.velocity.z = spillDir.z * spillSpeed;
      this.velocity.y = isSlide ? 2.4 : 1.7;

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playKick(0.5);
      }

      return {
        direction: spillDir,
        speed: spillSpeed
      };
    }

    canBeClaimedBy(player) {
      if (this.currentOwner) return false;
      if (this.freeBallTimer > 0) return false;
      if (player === this.lastTackledPlayer && this.lastTackledLockTimer > 0) return false;
      if (player.stunTimer > 0 || player.isTackling) return false;
      return true;
    }

    update(dt, goalPosts = [], players = []) {
      if (this.freeBallTimer > 0) {
        this.freeBallTimer = Math.max(0, this.freeBallTimer - dt);
      }
      if (this.lastTackledLockTimer > 0) {
        this.lastTackledLockTimer = Math.max(0, this.lastTackledLockTimer - dt);
        if (this.lastTackledLockTimer <= 0) this.lastTackledPlayer = null;
      }

      if (this.currentOwner) {
        const ownerPos = this.currentOwner.position;
        const fwd = this.currentOwner.getForwardVector();
        const dribbleOffset = this.currentOwner.isDribbling ? 0.62 : 0.75;
        this.position.x = ownerPos.x + fwd.x * dribbleOffset;
        this.position.z = ownerPos.z + fwd.z * dribbleOffset;
        this.position.y = this.radius;
        this.velocity.set(0, 0, 0);

        if (this.mesh && this.currentOwner.isMoving) {
          this.mesh.rotation.x += fwd.z * 0.15;
          this.mesh.rotation.z -= fwd.x * 0.15;
        }
      } else {
        this.velocity.y += this.gravity * dt;

        // Efeito Magnus (curva)
        if (Math.abs(this.angularVelocity.y) > 0.1) {
          const perpX = -this.velocity.z;
          const perpZ = this.velocity.x;
          const magnusScale = 0.04 * this.angularVelocity.y;
          this.velocity.x += perpX * magnusScale * dt;
          this.velocity.z += perpZ * magnusScale * dt;
          this.angularVelocity.y *= 0.98;
        }

        // Resistência do ar proporcional a dt
        const airDamp = Math.pow(this.airResistance, dt * 60);
        this.velocity.x *= airDamp;
        this.velocity.z *= airDamp;

        this.position.x += this.velocity.x * dt;
        this.position.y += this.velocity.y * dt;
        this.position.z += this.velocity.z * dt;

        const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        if (this.mesh && hSpeed > 0.05) {
          this.mesh.rotation.x += this.velocity.z * dt * 3.5;
          this.mesh.rotation.z -= this.velocity.x * dt * 3.5;
        }

        // Colisão e atrito progressivo com o gramado
        if (this.position.y <= this.radius) {
          this.position.y = this.radius;

          if (this.velocity.y < -1.0) {
            this.velocity.y = -this.velocity.y * this.restitution;
          } else {
            this.velocity.y = 0;
          }

          const grassDamp = Math.pow(this.groundFriction, dt * 60);
          this.velocity.x *= grassDamp;
          this.velocity.z *= grassDamp;

          if (hSpeed < 0.08) {
            this.velocity.x = 0;
            this.velocity.z = 0;
            this.isPowerShot = false;
          }
        }

        // Colisão da bola livre com jogadores no trajeto (interceptação / rebote corporal)
        if (players && players.length > 0 && hSpeed > 5.0) {
          this.checkPlayerCollisions(players);
        }

        this.checkGoalPostCollisions(goalPosts);
        this.checkNetCollisions();
      }

      if (this.mesh) {
        this.mesh.position.copy(this.position);
      }

      if (this.shadowMesh) {
        this.shadowMesh.position.x = this.position.x;
        this.shadowMesh.position.z = this.position.z;
        const heightFactor = Math.max(0.1, 1.0 - (this.position.y / 6.0));
        this.shadowMesh.scale.set(heightFactor, heightFactor, 1);
        this.shadowMesh.material.opacity = 0.45 * heightFactor;
      }

      if (this.trailPoints) {
        this.updatePowerTrail(dt);
      }
    }

    checkPlayerCollisions(players) {
      const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      for (const p of players) {
        if (p.isGoalkeeper) continue; // Goleiro tem lógica própria de defesa na IA
        if (p === this.lastOwner && this.freeBallTimer > 0.02) continue;

        const dx = this.position.x - p.position.x;
        const dz = this.position.z - p.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < this.radius + 0.42 && this.position.y < 1.85) {
          const isTeammateReceivingPass = (p.teamId === this.lastTouchTeam) && !this.isPowerShot && hSpeed < 28;
          // Se o companheiro está recebendo um passe ou um defensor interceptou um passe médio
          if (isTeammateReceivingPass || p.isIntercepting || hSpeed < 16) {
            if (this.canBeClaimedBy(p)) {
              this.setOwner(p);
              return;
            }
          }

          // Rebote físico no corpo do jogador (a bola não atravessa o jogador)
          const nx = dx / (dist || 1);
          const nz = dz / (dist || 1);
          this.position.x = p.position.x + nx * (this.radius + 0.44);
          this.position.z = p.position.z + nz * (this.radius + 0.44);

          const bounceSpeed = hSpeed * 0.45;
          this.velocity.x = nx * bounceSpeed;
          this.velocity.z = nz * bounceSpeed;
          this.lastTouchTeam = p.teamId;
          this.lastOwner = p;
          this.freeBallTimer = 0.18;
          return;
        }
      }
    }

    checkGoalPostCollisions(goalPosts) {
      for (const g of goalPosts) {
        const posts = [g.leftPost, g.rightPost];
        for (const p of posts) {
          const dx = this.position.x - p.x;
          const dz = this.position.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < this.radius + 0.12 && this.position.y < g.crossbarY) {
            const nx = dx / (dist || 1);
            const nz = dz / (dist || 1);
            this.velocity.x = nx * Math.abs(this.velocity.x) * 0.85;
            this.velocity.z = nz * Math.abs(this.velocity.z) * 0.85;
            if (typeof window !== 'undefined' && window.AudioManager) window.AudioManager.playPostHit();
            return;
          }
        }

        if (Math.abs(this.position.x - g.x) < 0.25 &&
            Math.abs(this.position.z) <= 3.75 &&
            Math.abs(this.position.y - g.crossbarY) < this.radius + 0.1) {
          this.velocity.y = -Math.abs(this.velocity.y) * 0.75;
          this.velocity.x *= -0.7;
          if (typeof window !== 'undefined' && window.AudioManager) window.AudioManager.playPostHit();
          return;
        }
      }
    }

    checkNetCollisions() {
      const inGoalZ = Math.abs(this.position.z) < this.goalHalfWidth;
      const inGoalY = this.position.y < this.goalHeight;

      if (inGoalZ && inGoalY) {
        if (this.position.x < -this.halfLength && this.position.x > -54.7) {
          this.velocity.multiplyScalar(0.7);
          if (this.position.x < -54.4) {
            this.position.x = -54.4;
            this.velocity.x = 0;
          }
        }
        if (this.position.x > this.halfLength && this.position.x < 54.7) {
          this.velocity.multiplyScalar(0.7);
          if (this.position.x > 54.4) {
            this.position.x = 54.4;
            this.velocity.x = 0;
          }
        }
      }
    }

    updatePowerTrail(dt) {
      if (this.powerTrailTimer > 0) {
        this.powerTrailTimer -= dt;
        this.trailHistory.unshift(this.position.clone());
        if (this.trailHistory.length > 50) this.trailHistory.pop();

        const positions = this.trailPoints.geometry.attributes.position.array;
        for (let i = 0; i < 50; i++) {
          if (i < this.trailHistory.length) {
            const p = this.trailHistory[i];
            positions[i * 3] = p.x + (Math.random() - 0.5) * 0.15;
            positions[i * 3 + 1] = p.y + (Math.random() - 0.5) * 0.15;
            positions[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.15;
          } else {
            positions[i * 3 + 1] = -100;
          }
        }
        this.trailPoints.geometry.attributes.position.needsUpdate = true;
        this.trailPoints.visible = true;
      } else {
        this.trailPoints.visible = false;
        this.trailHistory = [];
      }
    }

    reset(x = 0, z = 0) {
      this.currentOwner = null;
      this.lastOwner = null;
      this.lastTackledPlayer = null;
      this.lastTackledLockTimer = 0;
      this.freeBallTimer = 0;
      this.isFree = true;
      this.isInGoal = false;
      this.isPowerShot = false;
      this.powerTrailTimer = 0;
      this.position.set(x, this.radius, z);
      this.velocity.set(0, 0, 0);
      this.angularVelocity.set(0, 0, 0);
      if (this.mesh) this.mesh.position.copy(this.position);
    }
  }

  if (typeof window !== 'undefined') window.Ball = Ball;
  if (typeof module !== 'undefined' && module.exports) module.exports = Ball;
})(typeof window !== 'undefined' ? window : globalThis);

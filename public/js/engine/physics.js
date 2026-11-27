// WORLD FOOTBALL 27 - PRIME 3D Ball Physics Engine
// Física realista de futebol + Efeitos Visuais de SUPER CHUTE (POWER SHOT) com rastro de energia de fogo

class Ball {
  constructor(scene) {
    this.scene = scene;
    this.radius = 0.22;
    this.position = new THREE.Vector3(0, this.radius, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.angularVelocity = new THREE.Vector3(0, 0, 0);
    this.lastOwner = null;
    this.currentOwner = null;
    this.isFree = true;
    this.isInGoal = false;

    // Estados do Modo Power Shot
    this.isPowerShot = false;
    this.powerTrailTimer = 0;
    this.shotSpeedKmh = 0;

    // Constantes físicas
    this.gravity = -18.5;
    this.groundFriction = 0.984;
    this.airResistance = 0.995;
    this.restitution = 0.64;

    this.initMesh();
    this.initShadow();
    this.initPowerParticles();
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

    const texture = new THREE.CanvasTexture(canvas);
    const geo = new THREE.SphereGeometry(this.radius, 32, 32);
    const mat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.3,
      metalness: 0.15
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  initShadow() {
    const shadowGeo = new THREE.PlaneGeometry(this.radius * 2.2, this.radius * 2.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.02;
    this.scene.add(this.shadowMesh);
  }

  initPowerParticles() {
    // Sistema de partículas para o rastro em brasa do Super Chute Prime
    const particleCount = 60;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -100;
      positions[i * 3 + 2] = 0;

      // Gradiente de fogo azul/dourado
      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = i % 2 === 0 ? 0.8 : 0.2;
      colors[i * 3 + 2] = i % 2 === 0 ? 0.0 : 0.8;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.55,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });

    this.trailPoints = new THREE.Points(geo, mat);
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);
    this.trailHistory = [];
  }

  kick(dir, power, lift = 0.25, curve = 0, isPowerShot = false) {
    this.currentOwner = null;
    this.isFree = true;
    this.isPowerShot = isPowerShot;

    const shootDir = dir.clone().normalize();
    // Super Chute atinge até 46 m/s (~135 km/h real)
    const baseSpeed = isPowerShot ? 45 : 34;
    const speed = Math.min(48, Math.max(10, power * baseSpeed));

    this.velocity.x = shootDir.x * speed;
    this.velocity.z = shootDir.z * speed;
    this.velocity.y = Math.max(1.8, lift * speed * 0.45);

    this.angularVelocity.y = curve * 18;

    // Converte m/s para km/h para exibir no HUD
    this.shotSpeedKmh = Math.round(speed * 3.6);

    if (isPowerShot) {
      this.powerTrailTimer = 1.8;
      if (window.AudioManager) {
        window.AudioManager.playPowerShotBlast();
      }
      // Notifica o HUD de Super Chute
      const speedBanner = document.getElementById('shot-speed-banner');
      if (speedBanner) {
        speedBanner.textContent = `⚡ SUPER CHUTE: ${this.shotSpeedKmh} KM/H!`;
        speedBanner.classList.add('show');
        setTimeout(() => speedBanner.classList.remove('show'), 2800);
      }
    } else if (window.AudioManager) {
      window.AudioManager.playKick(power);
    }
  }

  pass(targetPos, speedMultiplier = 1.0) {
    this.currentOwner = null;
    this.isFree = true;
    this.isPowerShot = false;

    const toTarget = targetPos.clone().sub(this.position);
    const dist = toTarget.length();
    toTarget.y = 0;
    toTarget.normalize();

    const speed = Math.min(32, Math.max(14, (dist * 1.6) * speedMultiplier));
    this.velocity.x = toTarget.x * speed;
    this.velocity.z = toTarget.z * speed;
    this.velocity.y = dist > 18 ? 4.5 : 1.2;

    if (window.AudioManager) {
      window.AudioManager.playKick(0.6);
    }
  }

  update(dt, goalPosts = []) {
    if (this.currentOwner) {
      const ownerPos = this.currentOwner.position;
      const fwd = this.currentOwner.getForwardVector();
      this.position.x = ownerPos.x + fwd.x * 0.75;
      this.position.z = ownerPos.z + fwd.z * 0.75;
      this.position.y = this.radius;
      this.velocity.set(0, 0, 0);

      if (this.currentOwner.isMoving) {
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

      this.velocity.x *= this.airResistance;
      this.velocity.z *= this.airResistance;

      this.position.x += this.velocity.x * dt;
      this.position.y += this.velocity.y * dt;
      this.position.z += this.velocity.z * dt;

      const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (hSpeed > 0.05) {
        this.mesh.rotation.x += this.velocity.z * dt * 3.5;
        this.mesh.rotation.z -= this.velocity.x * dt * 3.5;
      }

      if (this.position.y <= this.radius) {
        this.position.y = this.radius;

        if (this.velocity.y < -1.0) {
          this.velocity.y = -this.velocity.y * this.restitution;
        } else {
          this.velocity.y = 0;
        }

        this.velocity.x *= this.groundFriction;
        this.velocity.z *= this.groundFriction;

        if (hSpeed < 0.08) {
          this.velocity.x = 0;
          this.velocity.z = 0;
          this.isPowerShot = false;
        }
      }

      this.checkGoalPostCollisions(goalPosts);
      this.checkNetCollisions();

      this.position.x = Math.max(-56, Math.min(56, this.position.x));
      this.position.z = Math.max(-37, Math.min(37, this.position.z));
    }

    this.mesh.position.copy(this.position);

    // Sombra dinâmica
    this.shadowMesh.position.x = this.position.x;
    this.shadowMesh.position.z = this.position.z;
    const heightFactor = Math.max(0.1, 1.0 - (this.position.y / 6.0));
    this.shadowMesh.scale.set(heightFactor, heightFactor, 1);
    this.shadowMesh.material.opacity = 0.45 * heightFactor;

    // Atualiza Rastro do Super Chute
    this.updatePowerTrail(dt);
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
          if (window.AudioManager) window.AudioManager.playPostHit();
          return;
        }
      }

      if (Math.abs(this.position.x - g.x) < 0.25 &&
          Math.abs(this.position.z) <= 3.75 &&
          Math.abs(this.position.y - g.crossbarY) < this.radius + 0.1) {
        this.velocity.y = -Math.abs(this.velocity.y) * 0.75;
        this.velocity.x *= -0.7;
        if (window.AudioManager) window.AudioManager.playPostHit();
        return;
      }
    }
  }

  checkNetCollisions() {
    const inGoalZ = Math.abs(this.position.z) < 3.66;
    const inGoalY = this.position.y < 2.44;

    if (inGoalZ && inGoalY) {
      if (this.position.x < -52.5 && this.position.x > -54.7) {
        this.velocity.multiplyScalar(0.7);
        if (this.position.x < -54.4) {
          this.position.x = -54.4;
          this.velocity.x = 0;
        }
      }
      if (this.position.x > 52.5 && this.position.x < 54.7) {
        this.velocity.multiplyScalar(0.7);
        if (this.position.x > 54.4) {
          this.position.x = 54.4;
          this.velocity.x = 0;
        }
      }
    }
  }

  reset(x = 0, z = 0) {
    this.currentOwner = null;
    this.lastOwner = null;
    this.isFree = true;
    this.isInGoal = false;
    this.isPowerShot = false;
    this.powerTrailTimer = 0;
    this.position.set(x, this.radius, z);
    this.velocity.set(0, 0, 0);
    this.angularVelocity.set(0, 0, 0);
    this.mesh.position.copy(this.position);
  }
}

window.Ball = Ball;

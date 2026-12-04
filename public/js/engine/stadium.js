// SOCCER STARS 2027 - PRIME 3D Vibrant Stadium & Effects Engine
// Gramado esmeralda vivo, arquibancadas com torcida colorida animada e fogos/confetes 3D nos gols!

class Stadium {
  constructor(scene) {
    this.scene = scene;
    this.fieldLength = 105;
    this.fieldWidth = 68;
    this.goalWidth = 7.32;
    this.goalHeight = 2.44;
    this.goalDepth = 2.2;
    this.goalPosts = [];
    this.crowdFans = [];
    this.confettiSystem = null;
    this.confettiVelocities = [];
    this.confettiTimer = 0;

    this.init();
  }

  init() {
    this.createVibrantPitch();
    this.createFieldMarkings();
    this.createGoals();
    this.createCornerFlags();
    this.createPerimeterBoards();
    this.createGrandstandsWithFans();
    this.createPrimeFloodlights();
    this.createConfettiSystem();
  }

  createVibrantPitch() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');

    const numTilesX = 20;
    const numTilesY = 14;
    const tileW = canvas.width / numTilesX;
    const tileH = canvas.height / numTilesY;

    // Cores esmeralda profundas e ricas para alto contraste com bola branca e uniformes brancos
    for (let x = 0; x < numTilesX; x++) {
      for (let y = 0; y < numTilesY; y++) {
        const isDark = (x + y) % 2 === 0;
        ctx.fillStyle = isDark ? '#14532d' : '#166534';
        ctx.fillRect(x * tileW, y * tileH, tileW, tileH);
      }
    }

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 14;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
    }
    ctx.putImageData(imgData, 0, 0);

    const pitchTexture = new THREE.CanvasTexture(canvas);
    pitchTexture.wrapS = THREE.RepeatWrapping;
    pitchTexture.wrapT = THREE.RepeatWrapping;

    const pitchGeo = new THREE.PlaneGeometry(this.fieldLength + 18, this.fieldWidth + 16);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: pitchTexture,
      roughness: 0.78,
      metalness: 0.06
    });

    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    this.scene.add(pitchMesh);
  }

  createFieldMarkings() {
    const group = new THREE.Group();
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const lineWidth = 0.22;
    const yOffset = 0.025;

    const createLine = (w, h, x, z) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const m = new THREE.Mesh(geo, lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, yOffset, z);
      group.add(m);
    };

    const halfL = this.fieldLength / 2;
    const halfW = this.fieldWidth / 2;

    createLine(this.fieldLength, lineWidth, 0, -halfW);
    createLine(this.fieldLength, lineWidth, 0, halfW);
    createLine(lineWidth, this.fieldWidth, -halfL, 0);
    createLine(lineWidth, this.fieldWidth, halfL, 0);
    createLine(lineWidth, this.fieldWidth, 0, 0);

    const circleGeo = new THREE.RingGeometry(9.15 - lineWidth / 2, 9.15 + lineWidth / 2, 64);
    const centerCircle = new THREE.Mesh(circleGeo, lineMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.set(0, yOffset, 0);
    group.add(centerCircle);

    const centerSpotGeo = new THREE.CircleGeometry(0.38, 16);
    const centerSpot = new THREE.Mesh(centerSpotGeo, lineMat);
    centerSpot.rotation.x = -Math.PI / 2;
    centerSpot.position.set(0, yOffset, 0);
    group.add(centerSpot);

    [-1, 1].forEach(side => {
      const goalX = side * halfL;
      const pL = 16.5;
      const pW = 40.3;
      createLine(lineWidth, pW, goalX - side * pL, 0);
      createLine(pL, lineWidth, goalX - side * (pL / 2), -pW / 2);
      createLine(pL, lineWidth, goalX - side * (pL / 2), pW / 2);

      const sL = 5.5;
      const sW = 18.32;
      createLine(lineWidth, sW, goalX - side * sL, 0);
      createLine(sL, lineWidth, goalX - side * (sL / 2), -sW / 2);
      createLine(sL, lineWidth, goalX - side * (sL / 2), sW / 2);

      const penSpot = new THREE.Mesh(centerSpotGeo, lineMat);
      penSpot.rotation.x = -Math.PI / 2;
      penSpot.position.set(goalX - side * 11, yOffset, 0);
      group.add(penSpot);

      const arcGeo = new THREE.RingGeometry(9.15 - lineWidth / 2, 9.15 + lineWidth / 2, 32, 1,
        side === -1 ? -0.85 : Math.PI - 0.85, 1.7);
      const penArc = new THREE.Mesh(arcGeo, lineMat);
      penArc.rotation.x = -Math.PI / 2;
      penArc.position.set(goalX - side * 11, yOffset, 0);
      group.add(penArc);
    });

    this.scene.add(group);
  }

  createGoals() {
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.15,
      metalness: 0.85
    });

    const netMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      wireframe: true,
      transparent: true,
      opacity: 0.5
    });

    const halfL = this.fieldLength / 2;
    const postRadius = 0.09;

    [-1, 1].forEach(side => {
      const goalGroup = new THREE.Group();
      const x = side * halfL;
      const facing = -side;

      const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, this.goalHeight, 16);
      const postL = new THREE.Mesh(postGeo, postMat);
      postL.position.set(0, this.goalHeight / 2, -this.goalWidth / 2);
      postL.castShadow = true;

      const postR = new THREE.Mesh(postGeo, postMat);
      postR.position.set(0, this.goalHeight / 2, this.goalWidth / 2);
      postR.castShadow = true;

      const barGeo = new THREE.CylinderGeometry(postRadius, postRadius, this.goalWidth + postRadius * 2, 16);
      const crossbar = new THREE.Mesh(barGeo, postMat);
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(0, this.goalHeight, 0);
      crossbar.castShadow = true;

      const backPostGeo = new THREE.CylinderGeometry(0.045, 0.045, this.goalDepth, 8);
      const backL = new THREE.Mesh(backPostGeo, postMat);
      backL.rotation.y = Math.PI / 2;
      backL.position.set(facing * (this.goalDepth / 2), 0.05, -this.goalWidth / 2);

      const backR = new THREE.Mesh(backPostGeo, postMat);
      backR.rotation.y = Math.PI / 2;
      backR.position.set(facing * (this.goalDepth / 2), 0.05, this.goalWidth / 2);

      const netBoxGeo = new THREE.BoxGeometry(this.goalDepth, this.goalHeight, this.goalWidth, 6, 6, 12);
      const net = new THREE.Mesh(netBoxGeo, netMat);
      net.position.set(facing * (this.goalDepth / 2), this.goalHeight / 2, 0);

      goalGroup.add(postL, postR, crossbar, backL, backR, net);
      goalGroup.position.set(x, 0, 0);
      this.scene.add(goalGroup);

      this.goalPosts.push({
        side,
        leftPost: new THREE.Vector3(x, this.goalHeight / 2, -this.goalWidth / 2),
        rightPost: new THREE.Vector3(x, this.goalHeight / 2, this.goalWidth / 2),
        crossbarY: this.goalHeight,
        x,
        facing
      });
    });
  }

  createCornerFlags() {
    const halfL = this.fieldLength / 2;
    const halfW = this.fieldWidth / 2;
    const corners = [[-halfL, -halfW], [-halfL, halfW], [halfL, -halfW], [halfL, halfW]];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide });

    corners.forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), poleMat);
      pole.position.set(x, 0.75, z);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.32), flagMat);
      flag.position.set(x + 0.22, 1.35, z);
      this.scene.add(pole, flag);
    });
  }

  createPerimeterBoards() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#064e3b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 128);

    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 38px Inter, sans-serif';
    ctx.fillText('⚽ SOCCER STARS 2027', 30, 78);

    ctx.fillStyle = '#facc15';
    ctx.fillText('🏆 MODO PRIME', 490, 78);

    ctx.fillStyle = '#38bdf8';
    ctx.fillText('⚡ POWER 2027', 790, 78);

    const ledTexture = new THREE.CanvasTexture(canvas);
    ledTexture.wrapS = THREE.RepeatWrapping;
    ledTexture.repeat.set(6, 1);

    const boardMat = new THREE.MeshStandardMaterial({
      map: ledTexture,
      emissive: 0x164e63,
      emissiveIntensity: 0.45,
      roughness: 0.25
    });

    const createBoard = (w, x, z, rotY) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, 0.28), boardMat);
      board.position.set(x, 0.55, z);
      board.rotation.y = rotY;
      this.scene.add(board);
    };

    const halfL = this.fieldLength / 2 + 5;
    const halfW = this.fieldWidth / 2 + 4;
    createBoard(this.fieldLength + 8, 0, -halfW, 0);
    createBoard(this.fieldLength + 8, 0, halfW, 0);
    createBoard(this.fieldWidth + 8, -halfL, 0, Math.PI / 2);
    createBoard(this.fieldWidth + 8, halfL, 0, Math.PI / 2);
  }

  createGrandstandsWithFans() {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const fanColors = [0xfacc15, 0xef4444, 0x38bdf8, 0x00ff88, 0xf472b6, 0xffffff];
    const fanMats = fanColors.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
    const fanGeo = new THREE.BoxGeometry(0.65, 0.9, 0.5);

    const createStand = (w, d, x, z, rotY, addFans = true) => {
      const group = new THREE.Group();
      const steps = 10;
      for (let i = 0; i < steps; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d / steps), standMat);
        step.position.set(0, (i + 1) * 1.35, (i - steps / 2) * (d / steps));
        group.add(step);

        // Adiciona torcedores coloridos nas arquibancadas
        if (addFans && i % 2 === 0) {
          const fanCount = Math.floor(w / 4.2);
          for (let f = 0; f < fanCount; f++) {
            const fan = new THREE.Mesh(fanGeo, fanMats[(f + i) % fanMats.length]);
            const fx = -w / 2 + 2 + f * 4.2 + (Math.random() - 0.5);
            fan.position.set(fx, (i + 1) * 1.35 + 1.1, (i - steps / 2) * (d / steps));
            fan.userData.baseY = fan.position.y;
            fan.userData.phase = Math.random() * Math.PI * 2;
            group.add(fan);
            this.crowdFans.push(fan);
          }
        }
      }
      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      this.scene.add(group);
    };

    const halfL = this.fieldLength / 2 + 18;
    const halfW = this.fieldWidth / 2 + 16;
    createStand(this.fieldLength + 20, 22, 0, -halfW - 6, 0, false);
    createStand(this.fieldLength + 20, 22, 0, halfW + 6, Math.PI, true);
    createStand(this.fieldWidth + 14, 22, -halfL - 6, 0, Math.PI / 2, true);
    createStand(this.fieldWidth + 14, 22, halfL + 6, 0, -Math.PI / 2, true);
  }

  createPrimeFloodlights() {
    const halfL = this.fieldLength / 2 + 14;
    const halfW = this.fieldWidth / 2 + 12;
    const corners = [[-halfL, -halfW], [-halfL, halfW], [halfL, -halfW], [halfL, halfW]];
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
    const flareGeo = new THREE.CircleGeometry(3.5, 16);
    const flareMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide });

    corners.forEach(([x, z]) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 32, 8), towerMat);
      tower.position.set(x, 16, z);
      this.scene.add(tower);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.0, 1.0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      panel.position.set(x, 31, z);
      panel.lookAt(0, 0, 0);
      this.scene.add(panel);

      const flare = new THREE.Mesh(flareGeo, flareMat);
      flare.position.set(x, 31, z);
      flare.lookAt(0, 0, 0);
      this.scene.add(flare);

      const spot = new THREE.SpotLight(0xfffbeb, 1.05, 190, Math.PI / 3.2, 0.45, 1);
      spot.position.set(x, 31, z);
      spot.target.position.set(0, 0, 0);
      spot.castShadow = true;
      spot.shadow.mapSize.width = 1024;
      spot.shadow.mapSize.height = 1024;
      spot.shadow.camera.near = 10;
      spot.shadow.camera.far = 190;
      spot.shadow.bias = -0.001;
      this.scene.add(spot, spot.target);
    });

    // Iluminação equilibrada: gramado nítido e uniformes vibrantes sem estourar o branco
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x052e16, 0.58);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.42);
    dirLight.position.set(18, 42, -25);
    this.scene.add(dirLight);
  }

  createConfettiSystem() {
    const count = 180;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      [1, 0.85, 0.1], [0, 1, 0.55], [0.2, 0.75, 1], [1, 0.25, 0.65], [1, 0.45, 0.1]
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 1] = -50;
      const c = palette[i % palette.length];
      colors[i * 3] = c[0];
      colors[i * 3 + 1] = c[1];
      colors[i * 3 + 2] = c[2];
      this.confettiVelocities.push(new THREE.Vector3(0, 0, 0));
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.65,
      vertexColors: true,
      transparent: true,
      opacity: 0.95
    });

    this.confettiSystem = new THREE.Points(geo, mat);
    this.confettiSystem.frustumCulled = false;
    this.confettiSystem.visible = false;
    this.scene.add(this.confettiSystem);
  }

  triggerGoalFireworks(originX = 0, originZ = 0) {
    if (!this.confettiSystem) return;
    this.confettiTimer = 4.2;
    this.confettiSystem.visible = true;
    const pos = this.confettiSystem.geometry.attributes.position.array;
    for (let i = 0; i < this.confettiVelocities.length; i++) {
      pos[i * 3] = originX + (Math.random() - 0.5) * 6;
      pos[i * 3 + 1] = 1.5 + Math.random() * 2;
      pos[i * 3 + 2] = originZ + (Math.random() - 0.5) * 8;
      this.confettiVelocities[i].set(
        (Math.random() - 0.5) * 14,
        8 + Math.random() * 12,
        (Math.random() - 0.5) * 14
      );
    }
    this.confettiSystem.geometry.attributes.position.needsUpdate = true;
  }

  update(dt, isExcited = false) {
    // Anima torcedores pulando na arquibancada
    const time = performance.now() * 0.005;
    const bounceAmp = isExcited ? 0.55 : 0.14;
    const bounceSpeed = isExcited ? 3.2 : 1.0;
    for (let i = 0; i < this.crowdFans.length; i++) {
      const fan = this.crowdFans[i];
      fan.position.y = fan.userData.baseY + Math.abs(Math.sin(time * bounceSpeed + fan.userData.phase)) * bounceAmp;
    }

    // Atualiza confetes de gol
    if (this.confettiTimer > 0 && this.confettiSystem) {
      this.confettiTimer -= dt;
      const pos = this.confettiSystem.geometry.attributes.position.array;
      for (let i = 0; i < this.confettiVelocities.length; i++) {
        const v = this.confettiVelocities[i];
        v.y -= 9.5 * dt;
        pos[i * 3] += v.x * dt;
        pos[i * 3 + 1] += v.y * dt;
        pos[i * 3 + 2] += v.z * dt;
        if (pos[i * 3 + 1] < 0.1) {
          pos[i * 3 + 1] = 0.1;
          v.x *= 0.85;
          v.z *= 0.85;
        }
      }
      this.confettiSystem.geometry.attributes.position.needsUpdate = true;
      if (this.confettiTimer <= 0) this.confettiSystem.visible = false;
    }
  }
}

window.Stadium = Stadium;

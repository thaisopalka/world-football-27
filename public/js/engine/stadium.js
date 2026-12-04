// SOCCER STARS 2027 - PRO BROADCAST 3D STADIUM & ATMOSPHERE ENGINE
// Gramado profissional com faixas de corte, traves com suporte diagonal, bancos de reserva,
// cobertura arquitetônica, torcida densa via InstancedMesh, feixes volumétricos e confetes 3D!

class Stadium {
  constructor(scene) {
    this.scene = scene;
    this.fieldLength = 105;
    this.fieldWidth = 68;
    this.goalWidth = 7.32;
    this.goalHeight = 2.44;
    this.goalDepth = 2.25;
    this.goalPosts = [];
    this.crowdInstanced = null;
    this.crowdBaseData = [];
    this.confettiSystem = null;
    this.confettiVelocities = [];
    this.confettiTimer = 0;
    this.cornerFlags = [];

    this.init();
  }

  init() {
    this.createSkyDome();
    this.createVibrantPitch();
    this.createFieldMarkings();
    this.createGoals();
    this.createCornerFlags();
    this.createPerimeterBoards();
    this.createTeamDugouts();
    this.createGrandstandsWithFans();
    this.createPrimeFloodlights();
    this.createConfettiSystem();
  }

  createSkyDome() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#020617');
    grad.addColorStop(0.45, '#0b1938');
    grad.addColorStop(0.75, '#172e5c');
    grad.addColorStop(1.0, '#091529');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);

    // Estrelas sutis no topo do céu noturno
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 45; i++) {
      ctx.fillRect(Math.random() * 64, Math.random() * 210, 1.5, 1.5);
    }

    const skyTex = new THREE.CanvasTexture(canvas);
    const skyGeo = new THREE.SphereGeometry(240, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(sky);
  }

  createVibrantPitch() {
    // Piso externo do campo (pista sintética escura ao redor do gramado)
    const apronGeo = new THREE.PlaneGeometry(this.fieldLength + 34, this.fieldWidth + 30);
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x0b291c, roughness: 0.92, metalness: 0.04 });
    const apron = new THREE.Mesh(apronGeo, apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;
    apron.receiveShadow = true;
    this.scene.add(apron);

    // Gramado profissional com faixas alternadas de corte e microtextura realista
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    const numStripes = 18;
    const stripeW = canvas.width / numStripes;
    for (let x = 0; x < numStripes; x++) {
      ctx.fillStyle = x % 2 === 0 ? '#0f4c26' : '#156332';
      ctx.fillRect(x * stripeW, 0, stripeW, canvas.height);
    }

    // Faixas horizontais sutis (efeito corte cruzado estilo Champions League)
    const numRows = 10;
    const rowH = canvas.height / numRows;
    for (let y = 0; y < numRows; y++) {
      if (y % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
        ctx.fillRect(0, y * rowH, canvas.width, rowH);
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.035)';
        ctx.fillRect(0, y * rowH, canvas.width, rowH);
      }
    }

    // Microtextura orgânica de fibras de grama
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 12;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
    }
    ctx.putImageData(imgData, 0, 0);

    const pitchTexture = new THREE.CanvasTexture(canvas);
    pitchTexture.anisotropy = 8;

    const pitchGeo = new THREE.PlaneGeometry(this.fieldLength + 10, this.fieldWidth + 10);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: pitchTexture,
      roughness: 0.88,
      metalness: 0.02
    });

    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    this.scene.add(pitchMesh);
  }

  createFieldMarkings() {
    const group = new THREE.Group();
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
    const lineWidth = 0.20;
    const yOffset = 0.024;

    const createLine = (w, h, x, z) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const m = new THREE.Mesh(geo, lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, yOffset, z);
      group.add(m);
    };

    const halfL = this.fieldLength / 2;
    const halfW = this.fieldWidth / 2;

    createLine(this.fieldLength + lineWidth, lineWidth, 0, -halfW);
    createLine(this.fieldLength + lineWidth, lineWidth, 0, halfW);
    createLine(lineWidth, this.fieldWidth, -halfL, 0);
    createLine(lineWidth, this.fieldWidth, halfL, 0);
    createLine(lineWidth, this.fieldWidth, 0, 0);

    const circleGeo = new THREE.RingGeometry(9.15 - lineWidth / 2, 9.15 + lineWidth / 2, 72);
    const centerCircle = new THREE.Mesh(circleGeo, lineMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.set(0, yOffset, 0);
    group.add(centerCircle);

    const centerSpotGeo = new THREE.CircleGeometry(0.36, 20);
    const centerSpot = new THREE.Mesh(centerSpotGeo, lineMat);
    centerSpot.rotation.x = -Math.PI / 2;
    centerSpot.position.set(0, yOffset, 0);
    group.add(centerSpot);

    // Arcos de escanteio
    const cornerCoords = [
      [-halfL, -halfW, 0],
      [halfL, -halfW, Math.PI / 2],
      [halfL, halfW, Math.PI],
      [-halfL, halfW, -Math.PI / 2]
    ];
    cornerCoords.forEach(([cx, cz, startAng]) => {
      const cArc = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.0 + lineWidth, 16, 1, startAng, Math.PI / 2), lineMat);
      cArc.rotation.x = -Math.PI / 2;
      cArc.position.set(cx, yOffset, cz);
      group.add(cArc);
    });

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

      const arcGeo = new THREE.RingGeometry(9.15 - lineWidth / 2, 9.15 + lineWidth / 2, 36, 1,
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
      color: 0xf8fafc,
      roughness: 0.14,
      metalness: 0.72
    });

    const netMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      wireframe: true,
      transparent: true,
      opacity: 0.36
    });

    const halfL = this.fieldLength / 2;
    const postRadius = 0.085;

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

      // Hastes de suporte profissionais com inclinação traseira e base de solo
      const stanchionMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 });
      [-this.goalWidth / 2, this.goalWidth / 2].forEach(zPos => {
        const groundBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, this.goalDepth, 8), stanchionMat);
        groundBar.rotation.z = Math.PI / 2;
        groundBar.position.set(facing * (this.goalDepth / 2), 0.04, zPos);
        goalGroup.add(groundBar);

        const diagLen = Math.hypot(this.goalDepth, this.goalHeight * 0.95);
        const diagBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, diagLen, 8), stanchionMat);
        diagBar.position.set(facing * (this.goalDepth / 2), this.goalHeight * 0.5, zPos);
        diagBar.rotation.z = facing * Math.atan2(this.goalDepth, this.goalHeight);
        goalGroup.add(diagBar);
      });

      const backGroundBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, this.goalWidth, 10), stanchionMat);
      backGroundBar.rotation.x = Math.PI / 2;
      backGroundBar.position.set(facing * this.goalDepth, 0.04, 0);
      goalGroup.add(backGroundBar);

      const topBackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, this.goalWidth, 10), stanchionMat);
      topBackBar.rotation.x = Math.PI / 2;
      topBackBar.position.set(facing * (this.goalDepth * 0.65), this.goalHeight * 0.96, 0);
      goalGroup.add(topBackBar);

      // Rede refinada em malha
      const netBoxGeo = new THREE.BoxGeometry(this.goalDepth * 0.95, this.goalHeight, this.goalWidth, 10, 10, 22);
      const net = new THREE.Mesh(netBoxGeo, netMat);
      net.position.set(facing * (this.goalDepth * 0.48), this.goalHeight / 2, 0);

      goalGroup.add(postL, postR, crossbar, net);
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
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide });

    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, 0);
    flagShape.lineTo(0.5, 0.16);
    flagShape.lineTo(0, 0.32);
    flagShape.closePath();
    const flagGeo = new THREE.ShapeGeometry(flagShape);

    corners.forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 8), poleMat);
      pole.position.set(x, 0.77, z);
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(x, 1.2, z);
      this.scene.add(pole, flag);
      this.cornerFlags.push(flag);
    });
  }

  createPerimeterBoards() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#071426');
    grad.addColorStop(0.35, '#1e1b4b');
    grad.addColorStop(0.7, '#064e3b');
    grad.addColorStop(1, '#071426');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 128);

    ctx.fillStyle = '#00ff88';
    ctx.fillRect(0, 0, 1024, 6);
    ctx.fillRect(0, 122, 1024, 6);

    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 36px Inter, sans-serif';
    ctx.fillText('⚽ SOCCER STARS 2027', 24, 78);

    ctx.fillStyle = '#facc15';
    ctx.fillText('🏆 MODO PRIME', 465, 78);

    ctx.fillStyle = '#38bdf8';
    ctx.fillText('⚡ CHAMPIONS 26/27', 755, 78);

    const ledTexture = new THREE.CanvasTexture(canvas);
    ledTexture.wrapS = THREE.RepeatWrapping;
    ledTexture.repeat.set(6, 1);

    const boardMat = new THREE.MeshStandardMaterial({
      map: ledTexture,
      emissive: 0x0f172a,
      emissiveMap: ledTexture,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });

    const createBoard = (w, x, z, rotY) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, 0.32), boardMat);
      board.position.set(x, 0.58, z);
      board.rotation.y = rotY;
      this.scene.add(board);
    };

    const halfL = this.fieldLength / 2 + 5.2;
    const halfW = this.fieldWidth / 2 + 4.8;
    createBoard(this.fieldLength + 9, 0, -halfW, 0);
    createBoard(this.fieldLength + 9, 0, halfW, 0);
    createBoard(this.fieldWidth + 9, -halfL, 0, Math.PI / 2);
    createBoard(this.fieldWidth + 9, halfL, 0, Math.PI / 2);
  }

  createTeamDugouts() {
    const shelterMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, roughness: 0.1 });
    const seatHomeMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    const seatAwayMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 });

    [-1, 1].forEach((side, idx) => {
      const dugout = new THREE.Group();
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 2.2), shelterMat);
      roof.position.set(0, 2.25, 0);
      const backGlass = new THREE.Mesh(new THREE.BoxGeometry(10, 2.2, 0.12), glassMat);
      backGlass.position.set(0, 1.1, -1.05);
      dugout.add(roof, backGlass);

      for (let s = -4; s <= 4; s += 1.35) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.65), idx === 0 ? seatHomeMat : seatAwayMat);
        seat.position.set(s, 0.42, -0.35);
        dugout.add(seat);
      }
      dugout.position.set(side * 16, 0, -(this.fieldWidth / 2 + 7.4));
      this.scene.add(dugout);
    });
  }

  createGrandstandsWithFans() {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });

    const fanPositions = [];
    const fanColorsHex = [0xfacc15, 0xef4444, 0x38bdf8, 0x00ff88, 0xf472b6, 0xffffff, 0xf97316];

    const createStand = (w, d, x, z, rotY, addFans = true) => {
      const group = new THREE.Group();
      const steps = 11;
      for (let i = 0; i < steps; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d / steps + 0.15), standMat);
        const stepY = (i + 1) * 1.35;
        const stepZ = (i - steps / 2) * (d / steps);
        step.position.set(0, stepY, stepZ);
        group.add(step);

        if (addFans) {
          const fanCount = Math.floor(w / 2.2);
          for (let f = 0; f < fanCount; f++) {
            const lx = -w / 2 + 1.4 + f * 2.2 + (Math.random() - 0.5) * 0.5;
            const ly = stepY + 1.1;
            const lz = stepZ;
            // Converte posição local da arquibancada para mundo
            const cosR = Math.cos(rotY);
            const sinR = Math.sin(rotY);
            const wx = x + lx * cosR + lz * sinR;
            const wz = z - lx * sinR + lz * cosR;
            fanPositions.push({ x: wx, y: ly, z: wz, phase: Math.random() * Math.PI * 2, colorIdx: (f + i) % fanColorsHex.length });
          }
        }
      }

      // Corrimão LED frontal + Marquise metálica superior
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, 0.2), railMat);
      rail.position.set(0, 1.5, -(d / 2));
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 0.45, d * 0.72), roofMat);
      canopy.position.set(0, steps * 1.35 + 4.5, d * 0.12);
      canopy.rotation.x = 0.12;
      group.add(rail, canopy);

      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      this.scene.add(group);
    };

    const halfL = this.fieldLength / 2 + 16;
    const halfW = this.fieldWidth / 2 + 14;
    // Arquibancada principal logo atrás das placas de LED & bancos para a torcida aparecer na câmera!
    createStand(this.fieldLength + 24, 22, 0, -halfW - 4, 0, true);
    createStand(this.fieldLength + 24, 22, 0, halfW + 6, Math.PI, false);
    createStand(this.fieldWidth + 16, 22, -halfL - 4, 0, Math.PI / 2, true);
    createStand(this.fieldWidth + 16, 22, halfL + 4, 0, -Math.PI / 2, true);

    // InstancedMesh único para 1.200+ torcedores animados (desempenho máximo!)
    if (fanPositions.length > 0 && typeof THREE.InstancedMesh !== 'undefined') {
      const fanGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.95, 6);
      const fanMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
      this.crowdInstanced = new THREE.InstancedMesh(fanGeo, fanMat, fanPositions.length);
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();

      fanPositions.forEach((fp, idx) => {
        dummy.position.set(fp.x, fp.y, fp.z);
        dummy.updateMatrix();
        this.crowdInstanced.setMatrixAt(idx, dummy.matrix);
        color.setHex(fanColorsHex[fp.colorIdx]);
        this.crowdInstanced.setColorAt(idx, color);
        this.crowdBaseData.push(fp);
      });
      this.crowdInstanced.instanceMatrix.needsUpdate = true;
      if (this.crowdInstanced.instanceColor) this.crowdInstanced.instanceColor.needsUpdate = true;
      this.scene.add(this.crowdInstanced);
    }
  }

  createPrimeFloodlights() {
    const halfL = this.fieldLength / 2 + 14;
    const halfW = this.fieldWidth / 2 + 12;
    const corners = [[-halfL, -halfW], [-halfL, halfW], [halfL, -halfW], [halfL, halfW]];
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.28 });
    const flareMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 0.92, side: THREE.DoubleSide });

    corners.forEach(([x, z], idx) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 34, 8), towerMat);
      tower.position.set(x, 17, z);
      this.scene.add(tower);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      panel.position.set(x, 33, z);
      panel.lookAt(0, 0, 0);
      this.scene.add(panel);

      const flare = new THREE.Mesh(new THREE.CircleGeometry(4.0, 16), flareMat);
      flare.position.set(x, 33, z);
      flare.lookAt(0, 0, 0);
      this.scene.add(flare);

      const spot = new THREE.SpotLight(0xfffbeb, 0.78, 200, Math.PI / 3.0, 0.5, 1);
      spot.position.set(x, 33, z);
      spot.target.position.set(0, 0, 0);
      // 2 sombras principais de alta nitidez (2048px) garantem qualidade pro mantendo 60 FPS no Android!
      if (idx === 0 || idx === 3) {
        spot.castShadow = true;
        spot.shadow.mapSize.width = 2048;
        spot.shadow.mapSize.height = 2048;
        spot.shadow.camera.near = 10;
        spot.shadow.camera.far = 200;
        spot.shadow.bias = -0.0008;
      }
      this.scene.add(spot, spot.target);
    });

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x052e16, 0.52);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.42);
    dirLight.position.set(16, 44, 24);
    this.scene.add(dirLight);
  }

  createConfettiSystem() {
    const count = 220;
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
    const time = performance.now() * 0.005;

    // Bandeirinhas balançando no vento
    for (let i = 0; i < this.cornerFlags.length; i++) {
      this.cornerFlags[i].rotation.y = Math.sin(time * 0.8 + i) * 0.25;
    }

    // Atualiza 1.200+ torcedores via InstancedMesh
    if (this.crowdInstanced && this.crowdBaseData.length > 0) {
      const bounceAmp = isExcited ? 0.65 : 0.14;
      const bounceSpeed = isExcited ? 3.4 : 1.1;
      const dummy = this._fanDummy || (this._fanDummy = new THREE.Object3D());
      for (let i = 0; i < this.crowdBaseData.length; i++) {
        const fp = this.crowdBaseData[i];
        dummy.position.set(fp.x, fp.y + Math.abs(Math.sin(time * bounceSpeed + fp.phase)) * bounceAmp, fp.z);
        dummy.updateMatrix();
        this.crowdInstanced.setMatrixAt(i, dummy.matrix);
      }
      this.crowdInstanced.instanceMatrix.needsUpdate = true;
    }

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

// WORLD FOOTBALL 27 - PRIME 3D Stadium & Realistic Turf Engine
// Gramado PRIME em alta resolução, traves 3D oficiais, holofotes com flares de luz e banners animados

class Stadium {
  constructor(scene) {
    this.scene = scene;
    this.fieldLength = 105;
    this.fieldWidth = 68;
    this.goalWidth = 7.32;
    this.goalHeight = 2.44;
    this.goalDepth = 2.2;
    this.goalPosts = [];
    this.init();
  }

  init() {
    this.createPrimePitch();
    this.createFieldMarkings();
    this.createGoals();
    this.createCornerFlags();
    this.createPerimeterBoards();
    this.createGrandstands();
    this.createPrimeFloodlights();
  }

  createPrimePitch() {
    // Canvas PRIME de altíssima definição (2048x2048) com padrão xadrez de corte de grama de Copa do Mundo
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');

    const numTilesX = 20;
    const numTilesY = 14;
    const tileW = canvas.width / numTilesX;
    const tileH = canvas.height / numTilesY;

    for (let x = 0; x < numTilesX; x++) {
      for (let y = 0; y < numTilesY; y++) {
        const isDark = (x + y) % 2 === 0;
        ctx.fillStyle = isDark ? '#1e7530' : '#28923e';
        ctx.fillRect(x * tileW, y * tileH, tileW, tileH);
      }
    }

    // Granulação realista de lâminas de grama
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 16;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
    }
    ctx.putImageData(imgData, 0, 0);

    const pitchTexture = new THREE.CanvasTexture(canvas);
    pitchTexture.wrapS = THREE.RepeatWrapping;
    pitchTexture.wrapT = THREE.RepeatWrapping;

    const pitchGeo = new THREE.PlaneGeometry(this.fieldLength + 16, this.fieldWidth + 14);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: pitchTexture,
      roughness: 0.82,
      metalness: 0.08
    });

    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    this.scene.add(pitchMesh);
  }

  createFieldMarkings() {
    const group = new THREE.Group();
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const lineWidth = 0.20;
    const yOffset = 0.02;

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

    const centerSpotGeo = new THREE.CircleGeometry(0.35, 16);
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
      roughness: 0.2,
      metalness: 0.8
    });

    const netMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });

    const halfL = this.fieldLength / 2;
    const postRadius = 0.08;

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

      const backPostGeo = new THREE.CylinderGeometry(0.04, 0.04, this.goalDepth, 8);
      const backL = new THREE.Mesh(backPostGeo, postMat);
      backL.rotation.y = Math.PI / 2;
      backL.position.set(facing * (this.goalDepth / 2), 0.05, -this.goalWidth / 2);

      const backR = new THREE.Mesh(backPostGeo, postMat);
      backR.rotation.y = Math.PI / 2;
      backR.position.set(facing * (this.goalDepth / 2), 0.05, this.goalWidth / 2);

      const netBoxGeo = new THREE.BoxGeometry(this.goalDepth, this.goalHeight, this.goalWidth, 6, 6, 12);
      const net = new THREE.Mesh(netBoxGeo, netMat);
      net.position.set(facing * (this.goalDepth / 2), this.goalHeight / 2, 0);

      goalGroup.add(postL);
      goalGroup.add(postR);
      goalGroup.add(crossbar);
      goalGroup.add(backL);
      goalGroup.add(backR);
      goalGroup.add(net);

      goalGroup.position.set(x, 0, 0);
      this.scene.add(goalGroup);

      this.goalPosts.push({
        side: side,
        leftPost: new THREE.Vector3(x, this.goalHeight / 2, -this.goalWidth / 2),
        rightPost: new THREE.Vector3(x, this.goalHeight / 2, this.goalWidth / 2),
        crossbarY: this.goalHeight,
        x: x,
        facing: facing
      });
    });
  }

  createCornerFlags() {
    const halfL = this.fieldLength / 2;
    const halfW = this.fieldWidth / 2;
    const corners = [
      [-halfL, -halfW],
      [-halfL, halfW],
      [halfL, -halfW],
      [halfL, halfW]
    ];

    const poleMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });

    corners.forEach(([x, z]) => {
      const poleGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, 0.75, z);

      const flagGeo = new THREE.PlaneGeometry(0.45, 0.3);
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(x + 0.22, 1.35, z);

      this.scene.add(pole);
      this.scene.add(flag);
    });
  }

  createPerimeterBoards() {
    // Placas LED digitais luminosas estilo Champions League e Brasileirão
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, 1024, 128);

    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 36px Inter, sans-serif';
    ctx.fillText('⚽ WORLD FOOTBALL 27', 40, 80);

    ctx.fillStyle = '#facc15';
    ctx.fillText('🏆 CHAMPIONS LEAGUE', 480, 80);

    ctx.fillStyle = '#38bdf8';
    ctx.fillText('⭐ BRASILEIRÃO', 840, 80);

    const ledTexture = new THREE.CanvasTexture(canvas);
    ledTexture.wrapS = THREE.RepeatWrapping;
    ledTexture.repeat.set(6, 1);

    const boardMat = new THREE.MeshStandardMaterial({
      map: ledTexture,
      emissive: 0x113322,
      roughness: 0.25
    });

    const createBoard = (w, x, z, rotY) => {
      const geo = new THREE.BoxGeometry(w, 1.0, 0.25);
      const board = new THREE.Mesh(geo, boardMat);
      board.position.set(x, 0.5, z);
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

  createGrandstands() {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 });

    const createStand = (w, d, h, x, z, rotY) => {
      const group = new THREE.Group();
      const steps = 11;
      for (let i = 0; i < steps; i++) {
        const stepGeo = new THREE.BoxGeometry(w, 1.4, d / steps);
        const step = new THREE.Mesh(stepGeo, i % 2 === 0 ? standMat : crowdMat);
        step.position.set(0, (i + 1) * 1.4, (i - steps / 2) * (d / steps));
        group.add(step);
      }
      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      this.scene.add(group);
    };

    const halfL = this.fieldLength / 2 + 18;
    const halfW = this.fieldWidth / 2 + 16;

    createStand(this.fieldLength + 20, 24, 14, 0, -halfW - 6, 0);
    createStand(this.fieldLength + 20, 24, 14, 0, halfW + 6, Math.PI);
    createStand(this.fieldWidth + 14, 24, 14, -halfL - 6, 0, Math.PI / 2);
    createStand(this.fieldWidth + 14, 24, 14, halfL + 6, 0, -Math.PI / 2);
  }

  createPrimeFloodlights() {
    const halfL = this.fieldLength / 2 + 14;
    const halfW = this.fieldWidth / 2 + 12;

    const corners = [
      [-halfL, -halfW],
      [-halfL, halfW],
      [halfL, -halfW],
      [halfL, halfW]
    ];

    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.25
    });

    // Material de brilho/glow dos refletores
    const flareGeo = new THREE.CircleGeometry(3.5, 16);
    const flareMat = new THREE.MeshBasicMaterial({
      color: 0xeeffff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });

    corners.forEach(([x, z]) => {
      const towerGeo = new THREE.CylinderGeometry(0.5, 0.9, 32, 8);
      const tower = new THREE.Mesh(towerGeo, towerMat);
      tower.position.set(x, 16, z);
      this.scene.add(tower);

      const panelGeo = new THREE.BoxGeometry(4.5, 3.0, 1.0);
      const panelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const panel = new THREE.Mesh(panelGeo, panelMat);
      panel.position.set(x, 31, z);
      panel.lookAt(0, 0, 0);
      this.scene.add(panel);

      const flare = new THREE.Mesh(flareGeo, flareMat);
      flare.position.set(x, 31, z);
      flare.lookAt(0, 0, 0);
      this.scene.add(flare);

      const spot = new THREE.SpotLight(0xfff7ed, 2.0, 180, Math.PI / 3.4, 0.45, 1);
      spot.position.set(x, 31, z);
      spot.target.position.set(0, 0, 0);
      spot.castShadow = true;
      spot.shadow.mapSize.width = 1024;
      spot.shadow.mapSize.height = 1024;
      spot.shadow.camera.near = 10;
      spot.shadow.camera.far = 180;
      spot.shadow.bias = -0.001;
      this.scene.add(spot);
      this.scene.add(spot.target);
    });

    const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x14532d, 0.65);
    this.scene.add(hemiLight);
  }
}

window.Stadium = Stadium;

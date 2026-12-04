// WORLD FOOTBALL 27 - PRIME Game Loop & Camera Director
// Conecta física realista, goleiros, dividida com espirro lateral, controles contextuais e câmera de transmissão

class GameApp {
  constructor() {
    this.container = document.getElementById('game-canvas-container');
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.stadium = null;
    this.ball = null;
    this.match = null;
    this.ai = null;
    this.input = null;
    this.lastTime = performance.now();
    this.cameraTarget = new THREE.Vector3(0, 0, 0);

    // Efeitos Prime de Câmera
    this.screenShake = 0.0;
    this.isPowerShotWindup = false;
    this.powerShotCamZoom = 0.0;

    this.init();
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030712);
    this.scene.fog = new THREE.FogExp2(0x030712, 0.006);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 300);
    this.camera.position.set(0, 22, -38);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.container.appendChild(this.renderer.domElement);

    this.stadium = new Stadium(this.scene);
    this.ball = new Ball(this.scene);
    this.match = new MatchManager(this.scene, this.ball);
    this.ai = new MatchAI(this.match);
    this.input = new InputManager();

    window.addEventListener('resize', () => this.onResize());

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);

    const startAudio = () => {
      if (window.AudioManager) window.AudioManager.init();
      window.removeEventListener('click', startAudio);
      window.removeEventListener('touchstart', startAudio);
    };
    window.addEventListener('click', startAudio);
    window.addEventListener('touchstart', startAudio);
  }

  onResize() {
    if (!this.camera || !this.renderer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate(now) {
    requestAnimationFrame(this.animate);

    let dt = Math.min(0.08, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.match && (this.match.isPaused || this.match.isMatchOver)) {
      this.input.update(dt);
      if (this.input.consumePause()) {
        this.match.togglePause();
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.isPowerShotWindup) {
      dt *= 0.45;
    }

    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    this.input.update(dt);

    if (this.input.consumePause()) {
      this.match.togglePause();
      return;
    }

    // Sincroniza modo contextual (Ataque vs Defesa)
    const matchMode = this.match.getMatchMode();
    this.input.setContextMode(matchMode);

    const p = this.match.controlledPlayer;
    if (p && !this.match.isGoalCelebration) {
      const mX = this.input.moveDir.x;
      const mY = this.input.moveDir.y;

      // Só aplica movimento livre se não estiver no meio de uma animação de carrinho/abordagem
      if (!p.isTackling && !p.isStandingTackle && !this.match.pendingTackleApproach && p.stunTimer <= 0) {
        const canSprint = this.input.isSprinting && p.stats.stamina > 12;
        let speed = canSprint ? 9.8 : 6.4;

        // Proteger Bola reduz velocidade levemente e posiciona corpo entre adversário e bola
        const shielding = this.input.isProtecting && this.ball.currentOwner === p;
        p.setShielding(shielding);
        if (shielding) speed = 4.2;

        // Interceptar coloca em postura defensiva voltada para a bola
        const intercepting = this.input.isIntercepting && this.ball.currentOwner !== p;
        p.setIntercepting(intercepting);
        if (intercepting) {
          speed = 5.4;
          const toBallX = this.ball.position.x - p.position.x;
          const toBallZ = this.ball.position.z - p.position.z;
          if (Math.hypot(toBallX, toBallZ) > 0.1) {
            p.heading = Math.atan2(toBallZ, toBallX);
          }
        }

        // Pressão: aproxima automaticamente do portador da bola
        if (this.input.isPressuring && this.ball.currentOwner !== p) {
          const dx = this.ball.position.x - p.position.x;
          const dz = this.ball.position.z - p.position.z;
          const dist = Math.hypot(dx, dz) || 1;
          p.velocity.x = (dx / dist) * 8.8;
          p.velocity.z = (dz / dist) * 8.8;
          p.isSprinting = true;
        } else {
          p.velocity.x = mX * speed;
          p.velocity.z = mY * speed;
          p.isSprinting = canSprint;
        }
      }

      this.ai.setPressAssist(this.input.isPressuring);

      // --- AÇÕES DE ATAQUE ---
      this.isPowerShotWindup = this.input.isChargingPowerShot;
      const powerShotVal = this.input.consumePowerShot();
      if (powerShotVal > 0) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.2) {
          p.performShoot();
          const aimZ = (mY * 14) + (Math.random() - 0.5) * 1.2;
          const goalTarget = new THREE.Vector3(52.5, 1.4 + powerShotVal * 1.1, aimZ);
          const shootDir = goalTarget.clone().sub(p.position).normalize();
          this.ball.kick(shootDir, powerShotVal, 0.22, mY * 0.3, true, p);
          this.screenShake = 0.55;
          if (window.AudioManager) {
            window.AudioManager.narrate(`Olha a bomba de ${p.name}! Super Chute!`);
          }
        }
      }

      const shotPower = this.input.consumeShot();
      if (shotPower > 0) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
          p.performShoot();
          // Considera direção do analógico e posição do jogador para mirar no gol
          const aimZ = Math.max(-3.8, Math.min(3.8, mY * 4.2 + p.position.z * 0.15));
          const goalTarget = new THREE.Vector3(52.5, 0.5 + shotPower * 1.9, aimZ);
          const shootDir = goalTarget.clone().sub(p.position).normalize();
          const lift = shotPower > 0.55 ? 0.28 : 0.08; // Rasteiro vs Alto
          this.ball.kick(shootDir, shotPower, lift, mY * 0.35, false, p);
        }
      }

      if (this.input.consumePass()) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
          this.executePass(p, false, mX, mY);
        }
      }

      if (this.input.consumeThrough()) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
          this.executePass(p, true, mX, mY);
        }
      }

      if (this.input.consumeDribble()) {
        const side = mY !== 0 ? (mY > 0 ? 1 : -1) : (Math.random() > 0.5 ? 1 : -1);
        p.performDribble(side);
      }

      // --- AÇÕES DE DEFESA ---
      if (this.input.consumeDividida()) {
        this.match.executeStandingTackle(p);
      }

      if (this.input.consumeSlideTackle()) {
        this.match.executeSlideTackle(p);
      }

      if (this.input.consumeSwitch()) {
        this.match.switchPlayer();
      }
    }

    const allPlayers = [...this.match.teamA, ...this.match.teamB];
    this.ball.update(dt, this.stadium.goalPosts, allPlayers);
    this.ai.update(dt, this.match.teamA, this.match.teamB, this.ball, this.match.controlledPlayer);
    this.match.teamA.forEach(pl => pl.update(dt));
    this.match.teamB.forEach(pl => pl.update(dt));
    this.match.update(dt);
    this.updateCamera(dt);
  }

  executePass(carrier, isLongPass, inputX = 0, inputY = 0) {
    // Usa direção do analógico se estiver inclinado, senão usa direção do corpo
    let aimDir;
    if (Math.hypot(inputX, inputY) > 0.2) {
      aimDir = new THREE.Vector3(inputX, 0, inputY).normalize();
    } else {
      aimDir = carrier.getForwardVector();
    }

    let bestTeammate = null;
    let bestScore = -999;

    for (const mate of this.match.teamA) {
      if (mate === carrier || mate.isGoalkeeper) continue;
      const toMate = mate.position.clone().sub(carrier.position);
      const dist = toMate.length();
      if (dist < 2.5 || dist > (isLongPass ? 55.0 : 34.0)) continue;

      toMate.y = 0;
      toMate.normalize();

      const dot = aimDir.x * toMate.x + aimDir.z * toMate.z;
      const distFactor = isLongPass ? (dist * 0.03) : (-dist * 0.015);
      const score = dot * 2.2 + distFactor;
      if (score > bestScore) {
        bestScore = score;
        bestTeammate = mate;
      }
    }

    if (bestTeammate) {
      carrier.performPass();
      if (isLongPass) {
        // Lançamento em profundidade / inversão de jogada
        const leadPos = bestTeammate.position.clone().add(new THREE.Vector3(8.0, 0, 0));
        leadPos.x = Math.min(49, leadPos.x);
        this.ball.pass(leadPos, 1.25, true, carrier);
      } else {
        this.ball.pass(bestTeammate.position, 1.0, false, carrier);
      }
      this.match.selectControlledPlayer(bestTeammate);
    }
  }

  updateCamera(dt) {
    if (this.match.isGoalCelebration && this.match.controlledPlayer) {
      const targetPos = this.match.controlledPlayer.position;
      this.cameraTarget.lerp(targetPos, dt * 4.0);
      this.camera.position.set(targetPos.x - 6, 4.5, targetPos.z - 8);
      this.camera.lookAt(this.cameraTarget.x, 1.2, this.cameraTarget.z);
      return;
    }

    const ballPos = this.ball.position;
    this.cameraTarget.x += (ballPos.x - this.cameraTarget.x) * (dt * 4.2);
    this.cameraTarget.z += (ballPos.z * 0.45 - this.cameraTarget.z) * (dt * 3.5);

    const targetZoom = this.isPowerShotWindup ? 6.5 : 0.0;
    this.powerShotCamZoom += (targetZoom - this.powerShotCamZoom) * (dt * 8.0);

    // Câmera ampla de transmissão estilo FC Mobile
    const camX = this.cameraTarget.x * 0.88;
    const camZ = (-40.0 + this.powerShotCamZoom) + Math.abs(ballPos.z) * 0.18;
    const camY = (23.5 - this.powerShotCamZoom * 0.5) + Math.max(0, ballPos.y * 0.25);

    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.2);
      shakeX = (Math.random() - 0.5) * this.screenShake * 1.8;
      shakeY = (Math.random() - 0.5) * this.screenShake * 1.8;
    }

    this.camera.position.set(camX + shakeX, camY + shakeY, camZ);
    this.camera.lookAt(this.cameraTarget.x, 0.8, this.cameraTarget.z);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.Game = new GameApp();
});

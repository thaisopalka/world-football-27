// WORLD FOOTBALL 27 - PRIME Game Loop & Camera Director
// Controle da partida com Câmera Dinâmica de SUPER CHUTE (POWER SHOT) e Tremor de Tela (Screen Shake)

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

    // Se estiver no windup do Super Chute, desacelera o tempo (câmera lenta estilo EA FC!)
    if (this.isPowerShotWindup) {
      dt *= 0.45;
    }

    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    this.input.update(dt);

    const p = this.match.controlledPlayer;
    if (p && !this.match.isGoalCelebration) {
      const mX = this.input.moveDir.x;
      const mY = this.input.moveDir.y;

      const speed = this.input.isSprinting ? 9.8 : 6.4;
      p.velocity.x = mX * speed;
      p.velocity.z = mY * speed;
      p.isSprinting = this.input.isSprinting;

      // 1. SUPER CHUTE PRIME (POWER SHOT)
      this.isPowerShotWindup = this.input.isChargingPowerShot;
      const powerShotVal = this.input.consumePowerShot();
      if (powerShotVal > 0) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
          p.performShoot();
          const aimZ = (mY * 14) + (Math.random() - 0.5) * 1.5;
          const goalTarget = new THREE.Vector3(52.5, 1.4 + powerShotVal * 1.2, aimZ);
          const shootDir = goalTarget.clone().sub(p.position).normalize();

          // Dispara o Super Chute com rastro de fogo e tremor de tela!
          this.ball.kick(shootDir, powerShotVal, 0.22, mY * 0.3, true);
          this.screenShake = 0.55;

          if (window.AudioManager) {
            window.AudioManager.narrate(`Olha a bomba de ${p.name}! Super Chute!`);
          }
        }
      }

      // 2. Chute Normal
      const shotPower = this.input.consumeShot();
      if (shotPower > 0) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 1.8) {
          p.performShoot();
          const aimZ = (mY * 12) + (Math.random() - 0.5) * 2;
          const goalTarget = new THREE.Vector3(52.5, 1.2 + shotPower * 1.5, aimZ);
          const shootDir = goalTarget.clone().sub(p.position).normalize();
          this.ball.kick(shootDir, shotPower, 0.2 + shotPower * 0.15, mY * 0.4, false);
        }
      }

      // 3. Passe Curto
      if (this.input.consumePass()) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 1.8) {
          this.executePass(p, false);
        }
      }

      // 4. Lançamento em Profundidade
      if (this.input.consumeThrough()) {
        if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 1.8) {
          this.executePass(p, true);
        }
      }

      // 5. Carrinho / Bote
      if (this.input.consumeTackle()) {
        p.performTackle();
        if (this.ball.currentOwner && this.ball.currentOwner.teamId === 1) {
          if (p.position.distanceTo(this.ball.currentOwner.position) < 1.8) {
            this.ball.currentOwner = p;
            this.ball.lastOwner = p;
            if (window.AudioManager) window.AudioManager.playTackle();
          }
        }
      }

      // 6. Troca de Jogador Manual
      if (this.input.consumeSwitch()) {
        this.match.switchPlayer();
      }
    }

    this.ball.update(dt, this.stadium.goalPosts);
    this.ai.update(dt, this.match.teamA, this.match.teamB, this.ball, this.match.controlledPlayer);
    this.match.teamA.forEach(pl => pl.update(dt, this.ball));
    this.match.teamB.forEach(pl => pl.update(dt, this.ball));
    this.match.update(dt);
    this.updateCamera(dt);
  }

  executePass(carrier, isThrough) {
    const fwd = carrier.getForwardVector();
    let bestTeammate = null;
    let bestDot = -1;

    for (const mate of this.match.teamA) {
      if (mate === carrier || mate.isGoalkeeper) continue;
      const toMate = mate.position.clone().sub(carrier.position);
      const dist = toMate.length();
      if (dist < 3.0 || dist > 38.0) continue;

      toMate.y = 0;
      toMate.normalize();

      const dot = fwd.x * toMate.x + fwd.z * toMate.z;
      if (dot > bestDot) {
        bestDot = dot;
        bestTeammate = mate;
      }
    }

    if (bestTeammate) {
      carrier.performShoot();
      if (isThrough) {
        const target = bestTeammate.position.clone().add(new THREE.Vector3(7.5, 0, 0));
        this.ball.pass(target, 1.25);
      } else {
        this.ball.pass(bestTeammate.position, 1.0);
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

    // Zoom dramático durante o windup do Super Chute
    const targetZoom = this.isPowerShotWindup ? 6.5 : 0.0;
    this.powerShotCamZoom += (targetZoom - this.powerShotCamZoom) * (dt * 8.0);

    const camX = this.cameraTarget.x * 0.88;
    const camZ = (-38.0 + this.powerShotCamZoom) + Math.abs(ballPos.z) * 0.2;
    const camY = (22.0 - this.powerShotCamZoom * 0.5) + Math.max(0, ballPos.y * 0.3);

    // Tremor de tela do Super Chute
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

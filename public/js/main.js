// SOCCER STARS 2027 - Main Game Loop, Camera Director & Multiplayer Wi-Fi Sync
// Conecta física 3D, goleiros, juiz, dividida, comandos extras, dancinhas e 2 Players via Wi-Fi/Online!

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
    this.profiles = null;
    this.tournament = null;

    this.lastTime = performance.now();
    this.cameraTarget = new THREE.Vector3(0, 0, 0);
    this.cameraMode = 0; // 0 = TV Ampla, 1 = Dinâmica, 2 = Ação Próxima

    this.screenShake = 0.0;
    this.isPowerShotWindup = false;
    this.powerShotCamZoom = 0.0;

    this.init();
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c1a3e);
    this.scene.fog = new THREE.FogExp2(0x0c1a3e, 0.0035);

    const aspect = window.innerWidth / window.innerHeight;
    const initFov = this.getResponsiveFov(aspect);
    this.camera = new THREE.PerspectiveCamera(initFov, aspect, 0.5, 320);
    this.camera.position.set(0, 18.5, 32);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    this.profiles = new ProfileManager(window.TEAMS_DATABASE, window.MARKET_PLAYERS);
    this.tournament = new TournamentManager(window.TEAMS_DATABASE, window.LEAGUES_DATABASE, window.getTeamsByLeague);

    this.stadium = new Stadium(this.scene);
    this.ball = new Ball(this.scene);
    this.match = new MatchManager(this.scene, this.ball, window.TEAMS_DATABASE, this.profiles);
    this.match.isPaused = true; // Aguarda o jogador escolher campeonato/time na Tela Inicial!
    this.ai = new MatchAI(this.match);
    this.input = new InputManager();

    this.setupNetworkHandlers();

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

  setupNetworkHandlers() {
    if (!window.NetworkManager) return;
    const net = window.NetworkManager;

    net.on('remote_state', (st) => {
      if (net.role !== 'guest' || !this.match || !st) return;

      // Sincroniza bola e placar recebidos do Player 1 (Host)
      if (st.ball) {
        this.ball.position.set(st.ball.x, st.ball.y, st.ball.z);
        this.ball.velocity.set(st.ball.vx, st.ball.vy, st.ball.vz);
        this.ball.isFree = st.ball.isFree;
        if (this.ball.mesh) this.ball.mesh.position.copy(this.ball.position);
      }
      if (Array.isArray(st.teamA)) {
        st.teamA.forEach((pd, idx) => {
          const pl = this.match.teamA[idx];
          if (pl) {
            pl.position.set(pd.x, 0, pd.z);
            pl.heading = pd.h;
            pl.isCelebrating = !!pd.cel;
            if (pd.exp && !pl.isExpelled) pl.expel();
            if (pl.group) {
              pl.group.position.copy(pl.position);
              pl.group.rotation.y = -pl.heading + Math.PI / 2;
            }
          }
        });
      }
      if (Array.isArray(st.teamB)) {
        st.teamB.forEach((pd, idx) => {
          const pl = this.match.teamB[idx];
          if (pl) {
            pl.position.set(pd.x, 0, pd.z);
            pl.heading = pd.h;
            pl.isCelebrating = !!pd.cel;
            if (pd.exp && !pl.isExpelled) pl.expel();
            if (pl.group) {
              pl.group.position.copy(pl.position);
              pl.group.rotation.y = -pl.heading + Math.PI / 2;
            }
          }
        });
      }
      if (typeof st.ctrlB === 'number' && this.match.teamB[st.ctrlB]) {
        this.match.selectControlledPlayerB(this.match.teamB[st.ctrlB]);
      }
      if (typeof st.scoreA === 'number') {
        this.match.scoreA = st.scoreA;
        this.match.scoreB = st.scoreB;
        const sa = document.getElementById('score-a');
        const sb = document.getElementById('score-b');
        if (sa) sa.textContent = st.scoreA;
        if (sb) sb.textContent = st.scoreB;
      }
      if (st.clock) {
        const cl = document.getElementById('match-clock');
        if (cl) cl.textContent = st.clock;
      }
    });

    net.on('match_start', (data) => {
      if (net.role === 'guest' && data.homeTeam && data.awayTeam) {
        this.match.loadTeams(data.homeTeam, data.awayTeam, {
          isTwoPlayer: true,
          isKnockout: !!data.isKnockout
        });
        if (typeof window.closeAllHubModals === 'function') window.closeAllHubModals();
      }
    });

    net.on('chat_emote', (msg) => {
      this.match.showEventBanner(`${msg.from}: ${msg.emote}`, 2.5);
    });
  }

  cycleCameraMode() {
    this.cameraMode = (this.cameraMode + 1) % 3;
    const labels = ['📺 CÂMERA: TV AMPLA', '🎥 CÂMERA: DINÂMICA', '🔥 CÂMERA: AÇÃO PRÓXIMA'];
    this.match.showEventBanner(labels[this.cameraMode], 1.6);
  }

  getResponsiveFov(aspect) {
    // Em celulares Android na vertical (portrait), amplia o FOV para enxergar bem a largura do campo
    if (aspect < 0.85) return Math.min(68, 44 / Math.max(0.65, aspect * 1.15));
    // Em celulares Android deitados (landscape ultra-wide)
    if (aspect > 1.75 && typeof window !== 'undefined' && window.innerHeight < 540) return 46;
    return 44;
  }

  onResize() {
    if (!this.camera || !this.renderer) return;
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.aspect = aspect;
    this.camera.fov = this.getResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate(now) {
    requestAnimationFrame(this.animate);

    let dt = Math.min(0.08, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.match && (this.match.isPaused || this.match.isMatchOver || this.match.penaltyMode)) {
      this.input.update(dt);
      if (this.input.consumePause() && !this.match.penaltyMode) {
        this.match.togglePause();
      }
      this.stadium.update(dt, false);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.isPowerShotWindup) dt *= 0.45;

    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    this.input.update(dt);

    if (this.input.consumePause()) {
      this.match.togglePause();
      return;
    }

    const net = window.NetworkManager;

    // Se for Guest (Player 2 no 2º Celular Android), envia seus comandos ao Host e sincroniza câmera/estádio
    if (net && net.role === 'guest') {
      const modeB = this.match.getMatchMode(1);
      this.input.setContextMode(modeB);
      this.match.syncContextualUI();

      net.sendInput({
        moveX: this.input.moveDir.x,
        moveY: this.input.moveDir.y,
        sprint: this.input.isSprinting,
        shootPower: this.input.consumeShot(),
        powerShotPower: this.input.consumePowerShot(),
        pass: this.input.consumePass(),
        through: this.input.consumeThrough(),
        dribble: this.input.consumeDribble(),
        protect: this.input.isProtecting,
        dividida: this.input.consumeDividida(),
        slideTackle: this.input.consumeSlideTackle(),
        pressure: this.input.isPressuring,
        intercept: this.input.isIntercepting,
        switchPlayer: this.input.consumeSwitch()
      });

      this.stadium.update(dt, this.match.isGoalCelebration);
      this.updateCamera(dt);
      return;
    }

    // Modo Cobrança de Falta (Bater Falta): analógico/teclado ajusta a mira e Chute/Passe cobra!
    if (this.match.freeKickMode && this.match.freeKickState && this.match.freeKickState.teamId === 0) {
      const aimDelta = (this.input.moveDir.y || 0) * dt * 1.4;
      if (Math.abs(aimDelta) > 0.001) this.match.adjustFreeKickAim(aimDelta);
      if (this.input.consumePowerShot() > 0) this.match.executeFreeKick('power');
      else if (this.input.consumeShot() > 0 || this.input.consumeFinesse()) this.match.executeFreeKick('curve');
      else if (this.input.consumePass() || this.input.consumeThrough()) this.match.executeFreeKick('pass');

      this.match.teamA.forEach(pl => pl.update(dt));
      this.match.teamB.forEach(pl => pl.update(dt));
      this.match.update(dt);
      this.stadium.update(dt, false);
      this.updateCamera(dt);
      return;
    }

    // Modo 1P ou Host (Player 1 autoritativo)
    const matchMode = this.match.getMatchMode(0);
    this.input.setContextMode(matchMode);

    const p = this.match.controlledPlayer;
    if (p && !p.isExpelled && !this.match.isGoalCelebration) {
      const hasInput = Math.abs(this.input.moveDir.x) > 0.05 || Math.abs(this.input.moveDir.y) > 0.05 ||
        this.input.isChargingShot || this.input.isChargingPowerShot ||
        this.input.passRequested || this.input.throughRequested || this.input.dribbleRequested;
      if (hasInput && this.match.kickoffGraceTimer > 0) {
        this.match.kickoffGraceTimer = 0;
      }

      this.applyHumanControls(p, 0, {
        moveX: this.input.moveDir.x,
        moveY: this.input.moveDir.y,
        sprint: this.input.isSprinting,
        protect: this.input.isProtecting,
        intercept: this.input.isIntercepting,
        pressure: this.input.isPressuring,
        powerShotPower: this.input.consumePowerShot(),
        shootPower: this.input.consumeShot(),
        finesse: this.input.consumeFinesse(),
        pass: this.input.consumePass(),
        through: this.input.consumeThrough(),
        dribble: this.input.consumeDribble(),
        skill: this.input.consumeSkill(),
        dance: this.input.consumeDance(),
        dividida: this.input.consumeDividida(),
        slideTackle: this.input.consumeSlideTackle(),
        switchPlayer: this.input.consumeSwitch()
      }, true);
      this.isPowerShotWindup = this.input.isChargingPowerShot;
      this.ai.setPressAssist(this.input.isPressuring);
    }

    // Se houver Player 2 conectado na sala Wi-Fi, aplica comandos dele no Time B!
    if (this.match.isTwoPlayer && net && net.role === 'host' && this.match.controlledPlayerB) {
      const p2 = this.match.controlledPlayerB;
      if (!p2.isExpelled && !this.match.isGoalCelebration) {
        const rInput = net.consumeRemoteActions();
        this.applyHumanControls(p2, 1, rInput, false);
      }
    }

    const allPlayers = [...this.match.teamA, ...this.match.teamB];
    this.ball.update(dt, this.stadium.goalPosts, allPlayers);
    this.ai.update(dt, this.match.teamA, this.match.teamB, this.ball, this.match.controlledPlayer, this.match.controlledPlayerB);
    this.match.teamA.forEach(pl => pl.update(dt));
    this.match.teamB.forEach(pl => pl.update(dt));
    this.match.update(dt);
    this.stadium.update(dt, this.match.isGoalCelebration);
    this.updateCamera(dt);

    // Envia snapshot de estado ao Player 2 se estiver online em sala
    if (net && net.role === 'host') {
      const clockEl = document.getElementById('match-clock');
      net.sendState({
        ball: {
          x: +this.ball.position.x.toFixed(2),
          y: +this.ball.position.y.toFixed(2),
          z: +this.ball.position.z.toFixed(2),
          vx: +this.ball.velocity.x.toFixed(2),
          vy: +this.ball.velocity.y.toFixed(2),
          vz: +this.ball.velocity.z.toFixed(2),
          isFree: this.ball.isFree
        },
        teamA: this.match.teamA.map(pl => ({ x: +pl.position.x.toFixed(2), z: +pl.position.z.toFixed(2), h: +pl.heading.toFixed(2), cel: pl.isCelebrating, exp: pl.isExpelled })),
        teamB: this.match.teamB.map(pl => ({ x: +pl.position.x.toFixed(2), z: +pl.position.z.toFixed(2), h: +pl.heading.toFixed(2), cel: pl.isCelebrating, exp: pl.isExpelled })),
        ctrlB: this.match.teamB.indexOf(this.match.controlledPlayerB),
        scoreA: this.match.scoreA,
        scoreB: this.match.scoreB,
        clock: clockEl ? clockEl.textContent : '00:00'
      });
    }
  }

  applyHumanControls(p, teamId, cmd, allowShake = true) {
    const goalX = teamId === 0 ? 52.5 : -52.5;
    const mX = cmd.moveX || 0;
    const mY = cmd.moveY || 0;

    if (!p.isTackling && !p.isStandingTackle && !(teamId === 0 && this.match.pendingTackleApproach) && p.stunTimer <= 0) {
      const canSprint = !!cmd.sprint && p.stats.stamina > 12;
      let speed = canSprint ? 10.2 : 6.8; // Movimento mais ágil e gostoso de controlar!

      const shielding = !!cmd.protect && this.ball.currentOwner === p;
      p.setShielding(shielding);
      if (shielding) speed = 4.4;

      const intercepting = !!cmd.intercept && this.ball.currentOwner !== p;
      p.setIntercepting(intercepting);
      if (intercepting) {
        speed = 5.6;
        const toBallX = this.ball.position.x - p.position.x;
        const toBallZ = this.ball.position.z - p.position.z;
        if (Math.hypot(toBallX, toBallZ) > 0.1) p.heading = Math.atan2(toBallZ, toBallX);
      }

      if (cmd.pressure && this.ball.currentOwner !== p) {
        const dx = this.ball.position.x - p.position.x;
        const dz = this.ball.position.z - p.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        p.velocity.x = (dx / dist) * 9.0;
        p.velocity.z = (dz / dist) * 9.0;
        p.isSprinting = true;
      } else {
        p.velocity.x = mX * speed;
        p.velocity.z = mY * speed;
        if (p.isDribbling && p.dribbleTimer > 0.15) {
          const right = new THREE.Vector3(-Math.sin(p.heading), 0, Math.cos(p.heading));
          p.velocity.x += right.x * (p.dribbleSide || 1) * 3.8;
          p.velocity.z += right.z * (p.dribbleSide || 1) * 3.8;
        }
        p.isSprinting = canSprint;
      }
    }

    // Power Shot
    if (cmd.powerShotPower > 0) {
      if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.2) {
        p.performShoot();
        const aimZ = (mY * 14) + (Math.random() - 0.5) * 1.2;
        const goalTarget = new THREE.Vector3(goalX, 1.4 + cmd.powerShotPower * 1.1, aimZ);
        const shootDir = goalTarget.clone().sub(p.position).normalize();
        this.ball.kick(shootDir, cmd.powerShotPower, 0.22, mY * 0.3, true, p);
        if (allowShake) this.screenShake = 0.55;
        if (window.AudioManager) window.AudioManager.narrate(`Olha a bomba de ${p.name}! Super Chute!`);
      }
    }

    // Chute Colocado (com muita curva!)
    if (cmd.finesse) {
      if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.1) {
        p.performShoot();
        const aimZ = Math.max(-3.5, Math.min(3.5, mY * 3.8));
        const goalTarget = new THREE.Vector3(goalX, 1.4, aimZ);
        const shootDir = goalTarget.clone().sub(p.position).normalize();
        this.ball.kick(shootDir, 0.78, 0.28, (aimZ >= 0 ? -1.4 : 1.4), false, p);
        this.match.showEventBanner(`🎯 CHUTE COLOCADO DE ${p.name.toUpperCase()}!`, 1.4);
      }
    }

    // Chute Normal
    if (cmd.shootPower > 0) {
      if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
        p.performShoot();
        const aimZ = Math.max(-3.8, Math.min(3.8, mY * 4.2 + p.position.z * 0.15));
        const goalTarget = new THREE.Vector3(goalX, 0.5 + cmd.shootPower * 1.9, aimZ);
        const shootDir = goalTarget.clone().sub(p.position).normalize();
        const lift = cmd.shootPower > 0.55 ? 0.28 : 0.08;
        this.ball.kick(shootDir, cmd.shootPower, lift, mY * 0.35, false, p);
      }
    }

    // Passe / Lançamento
    if (cmd.pass) {
      if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
        this.executePass(p, teamId, false, mX, mY);
      }
    }
    if (cmd.through) {
      if (this.ball.currentOwner === p || p.position.distanceTo(this.ball.position) < 2.0) {
        this.executePass(p, teamId, true, mX, mY);
      }
    }

    // Drible / Finta / Dancinha
    if (cmd.dribble) {
      const side = mY !== 0 ? (mY > 0 ? 1 : -1) : (Math.random() > 0.5 ? 1 : -1);
      p.performDribble(side);
    }
    if (cmd.skill) {
      p.performSkillMove();
    }
    if (cmd.dance) {
      p.performCelebration();
      this.match.showEventBanner(`💃 DANCINHA DE ${p.name.toUpperCase()}!`, 1.5);
    }

    // Defesa: Dividida, Carrinho e Troca
    if (cmd.dividida) this.match.executeStandingTackle(p);
    if (cmd.slideTackle) this.match.executeSlideTackle(p);
    if (cmd.switchPlayer) this.match.switchPlayer(teamId);
  }

  executePass(carrier, teamId, isLongPass, inputX = 0, inputY = 0) {
    const teamArr = teamId === 0 ? this.match.teamA : this.match.teamB;
    const fwdDir = teamId === 0 ? 1 : -1;

    let aimDir;
    if (Math.hypot(inputX, inputY) > 0.2) {
      aimDir = new THREE.Vector3(inputX, 0, inputY).normalize();
    } else {
      aimDir = carrier.getForwardVector();
    }

    let bestTeammate = null;
    let bestScore = -999;

    for (const mate of teamArr) {
      if (mate === carrier || mate.isGoalkeeper || mate.isExpelled) continue;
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
        const leadPos = bestTeammate.position.clone().add(new THREE.Vector3(fwdDir * 8.0, 0, 0));
        leadPos.x = Math.max(-49, Math.min(49, leadPos.x));
        this.ball.pass(leadPos, 1.25, true, carrier);
      } else {
        this.ball.pass(bestTeammate.position, 1.0, false, carrier);
      }
      if (teamId === 0) this.match.selectControlledPlayer(bestTeammate);
      else if (this.match.isTwoPlayer) this.match.selectControlledPlayerB(bestTeammate);
    }
  }

  updateCamera(dt) {
    if (this.match.isGoalCelebration && this.match.controlledPlayer) {
      const targetPos = this.match.controlledPlayer.position;
      this.cameraTarget.lerp(targetPos, dt * 4.0);
      this.camera.position.set(targetPos.x - 6, 4.5, targetPos.z + 8);
      this.camera.lookAt(this.cameraTarget.x, 1.2, this.cameraTarget.z);
      return;
    }

    const ballPos = this.ball.position;
    this.cameraTarget.x += (ballPos.x - this.cameraTarget.x) * (dt * 4.5);
    this.cameraTarget.z += (ballPos.z * 0.45 - this.cameraTarget.z) * (dt * 3.8);

    const targetZoom = this.isPowerShotWindup ? 6.5 : 0.0;
    this.powerShotCamZoom += (targetZoom - this.powerShotCamZoom) * (dt * 8.0);

    // Câmera no lado +Z olhando para 0: esquerda = -X (seu gol), direita = +X (gol adversário), cima = -Z, baixo = +Z
    const isPortraitMobile = typeof window !== 'undefined' && (window.innerWidth / Math.max(1, window.innerHeight)) < 0.85;
    const isLandscapeMobile = typeof window !== 'undefined' && window.innerHeight < 540 && window.innerWidth > window.innerHeight;
    const distScale = isPortraitMobile ? 1.12 : (isLandscapeMobile ? 1.06 : 1.0);

    let baseZ = 32.0 * distScale;
    let baseY = 18.5 * distScale;
    if (this.cameraMode === 1) { baseZ = 27.5 * distScale; baseY = 15.0 * distScale; }
    else if (this.cameraMode === 2) { baseZ = 21.5 * distScale; baseY = 11.2 * distScale; }

    const camX = this.cameraTarget.x * 0.90;
    const camZ = (baseZ - this.powerShotCamZoom) + Math.abs(ballPos.z) * 0.16;
    const camY = (baseY - this.powerShotCamZoom * 0.45) + Math.max(0, ballPos.y * 0.25);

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
  if (typeof window.initSoccerStarsUI === 'function') {
    window.initSoccerStarsUI();
  }
});

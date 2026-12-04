// WORLD FOOTBALL 27 - PRIME Match Management, Rules & Dividida Physics Engine
// Regras completas: Dividida com espirro lateral real, Carrinho, Faltas, Pênaltis, Laterais,
// Escanteios, Tiros de Meta, Pausa/Retomada, 1º/2º Tempo e Troca Contextual Ataque/Defesa

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

  class MatchManager {
    constructor(scene, ball, teamsDb = null) {
      this.scene = scene;
      this.ball = ball;
      this.teamsDb = teamsDb || (typeof TEAMS_DATABASE !== 'undefined' ? TEAMS_DATABASE : globalScope.TEAMS_DATABASE);

      this.scoreA = 0;
      this.scoreB = 0;
      this.matchTime = 0; // segundos simulados (0..5400 => 0..90 min)
      this.half = 1;
      this.isPlaying = true;
      this.isPaused = false;
      this.isMatchOver = false;
      this.isGoalCelebration = false;
      this.celebrationTimer = 0;
      this.eventBannerTimer = 0;

      // Controle de abordagem automática quando aperta DIVIDIDA longe do adversário
      this.pendingTackleApproach = null; // { tackler, target, isSlide, timer }

      // Clubes ativos (Padrão: Flamengo vs Real Madrid)
      this.homeTeamKey = 'flamengo';
      this.awayTeamKey = 'realmadrid';

      this.teamA = [];
      this.teamB = [];
      this.controlledPlayer = null;
      this.lastUiMode = null;

      this.initTeams();
      this.initRadar();
    }

    loadTeams(homeKey, awayKey) {
      this.homeTeamKey = homeKey;
      this.awayTeamKey = awayKey;

      this.teamA.forEach(p => p.destroy());
      this.teamB.forEach(p => p.destroy());
      this.teamA = [];
      this.teamB = [];

      this.scoreA = 0;
      this.scoreB = 0;
      this.matchTime = 0;
      this.half = 1;
      this.isMatchOver = false;
      this.isPaused = false;
      this.isPlaying = true;
      this.pendingTackleApproach = null;

      if (typeof document !== 'undefined') {
        const scoreAEl = document.getElementById('score-a');
        const scoreBEl = document.getElementById('score-b');
        const halfEl = document.getElementById('match-half');
        const ftModal = document.getElementById('fulltime-modal');
        if (scoreAEl) scoreAEl.textContent = '0';
        if (scoreBEl) scoreBEl.textContent = '0';
        if (halfEl) halfEl.textContent = '1ºT';
        if (ftModal) ftModal.style.display = 'none';
      }

      this.initTeams();

      const home = this.teamsDb[this.homeTeamKey];
      const away = this.teamsDb[this.awayTeamKey];
      if (typeof window !== 'undefined' && window.AudioManager && home && away) {
        window.AudioManager.narrate(`Começa o jogão! ${home.name} contra ${away.name}! Haja coração, torcedor!`);
      }

      this.resetKickoff();
    }

    initTeams() {
      const homeData = this.teamsDb[this.homeTeamKey] || this.teamsDb.flamengo;
      const awayData = this.teamsDb[this.awayTeamKey] || this.teamsDb.realmadrid;

      if (typeof document !== 'undefined') {
        const nameA = document.getElementById('team-name-a');
        const nameB = document.getElementById('team-name-b');
        const flagA = document.getElementById('team-flag-a');
        const flagB = document.getElementById('team-flag-b');
        if (nameA) nameA.textContent = homeData.shortName;
        if (nameB) nameB.textContent = awayData.shortName;
        if (flagA) flagA.textContent = homeData.flag;
        if (flagB) flagB.textContent = awayData.flag;
      }

      const PlayerClass = typeof Player !== 'undefined' ? Player : globalScope.Player;

      homeData.roster.forEach(p => {
        const pl = new PlayerClass(this.scene, {
          ...p,
          teamId: 0,
          teamData: homeData
        });
        this.teamA.push(pl);
      });

      awayData.roster.forEach(p => {
        const pl = new PlayerClass(this.scene, {
          ...p,
          teamId: 1,
          teamData: awayData
        });
        this.teamB.push(pl);
      });

      const starIdx = homeData.roster.findIndex(r => r.isStar);
      this.selectControlledPlayer(this.teamA[starIdx !== -1 ? starIdx : 6]);
    }

    selectControlledPlayer(player) {
      if (!player) return;
      if (this.controlledPlayer) {
        this.controlledPlayer.setControlled(false);
        this.controlledPlayer.setShielding(false);
        this.controlledPlayer.setIntercepting(false);
      }
      this.controlledPlayer = player;
      this.controlledPlayer.setControlled(true);

      if (typeof document !== 'undefined') {
        const nameEl = document.getElementById('hud-player-name');
        const numEl = document.getElementById('hud-player-number');
        const posEl = document.getElementById('hud-player-pos');
        if (nameEl) nameEl.textContent = player.name.toUpperCase();
        if (numEl) numEl.textContent = '#' + player.number;
        if (posEl) posEl.textContent = player.role;
      }
    }

    switchPlayer() {
      let closest = null;
      let minDist = 999;
      for (const p of this.teamA) {
        if (p.isGoalkeeper || p === this.controlledPlayer) continue;
        const d = p.position.distanceTo(this.ball.position);
        if (d < minDist) {
          minDist = d;
          closest = p;
        }
      }
      if (closest) {
        this.pendingTackleApproach = null;
        this.selectControlledPlayer(closest);
      }
    }

    getMatchMode() {
      if (this.ball.currentOwner) {
        return this.ball.currentOwner.teamId === 0 ? 'attack' : 'defense';
      }
      // Quando a bola está solta, verifica qual time está mais próximo
      let minA = 999;
      let minB = 999;
      for (const p of this.teamA) {
        const d = p.position.distanceTo(this.ball.position);
        if (d < minA) minA = d;
      }
      for (const p of this.teamB) {
        const d = p.position.distanceTo(this.ball.position);
        if (d < minB) minB = d;
      }
      return minA <= minB + 1.2 ? 'attack' : 'defense';
    }

    togglePause() {
      if (this.isMatchOver) return this.isPaused;
      this.setPaused(!this.isPaused);
      return this.isPaused;
    }

    setPaused(flag) {
      this.isPaused = !!flag;
      if (typeof document !== 'undefined') {
        const pauseModal = document.getElementById('pause-modal');
        if (pauseModal) pauseModal.style.display = this.isPaused ? 'flex' : 'none';
      }
    }

    showEventBanner(text, duration = 2.0) {
      this.eventBannerTimer = duration;
      if (typeof document !== 'undefined') {
        const el = document.getElementById('match-event-banner');
        if (el) {
          el.textContent = text;
          el.classList.add('show');
        }
      }
    }

    /**
     * MECÂNICA DA DIVIDIDA (PRIORIDADE MÁXIMA):
     * - Se o jogador estiver longe, aproxima automaticamente até entrar no alcance.
     * - Ao executar no alcance, acerta a bola e a faz ESPIRRAR PARA O LADO (vetor lateral real).
     * - Libera a posse, aplica trava na bola solta e atordoa brevemente o adversário.
     * - Possui recarga (cooldown) e verificação de falta/pênalti quando contato é irregular.
     */
    executeStandingTackle(tackler) {
      if (!tackler || tackler.tackleCooldown > 0 || tackler.isTackling || tackler.isStandingTackle) {
        return { executed: false, reason: 'cooldown' };
      }

      const carrier = this.ball.currentOwner;
      if (!carrier || carrier.teamId === tackler.teamId) {
        // Se a bola está livre e próxima, apenas dá o bote tentando alcançá-la
        const distFree = tackler.position.distanceTo(this.ball.position);
        if (distFree <= 2.3) {
          tackler.performStandingTackle();
          if (this.ball.isFree) {
            this.ball.spillLateral(tackler, null, false);
            return { executed: true, hitBall: true, looseSpill: true };
          }
        }
        return { executed: false, reason: 'no_opponent_carrier' };
      }

      const distToCarrier = tackler.position.distanceTo(carrier.position);
      const distToBall = tackler.position.distanceTo(this.ball.position);
      const effectiveDist = Math.min(distToCarrier, distToBall);

      // Se estiver longe (entre 2.35m e 9.0m), aproxima o jogador do adversário
      if (effectiveDist > 2.35 && effectiveDist <= 9.0) {
        this.pendingTackleApproach = {
          tackler,
          target: carrier,
          isSlide: false,
          timer: 0.9
        };
        return { executed: false, approaching: true };
      }

      if (effectiveDist > 9.0) {
        tackler.performStandingTackle();
        return { executed: true, hitBall: false, reason: 'too_far' };
      }

      // Está no alcance! Executa animação e impacto real da dividida
      const started = tackler.performStandingTackle();
      if (!started) return { executed: false, reason: 'cooldown' };

      // Verifica ângulo de ataque (por trás tem risco de falta, e se proteger bola reduz chance)
      const tacklerFwd = tackler.getForwardVector();
      const carrierFwd = carrier.getForwardVector();
      const alignment = tacklerFwd.x * carrierFwd.x + tacklerFwd.z * carrierFwd.z; // > 0.65 = por trás
      const shieldingPenalty = carrier.isShielding ? 0.35 : 0.0;
      const foulChance = (alignment > 0.72 ? 0.16 : 0.03) + (shieldingPenalty * 0.15);

      if (Math.random() < foulChance) {
        this.triggerFoul(tackler, carrier, false);
        return { executed: true, foul: true };
      }

      // Se o adversário estiver protegendo muito bem de frente, pode resistir raramente; caso contrário a bola espirra!
      if (carrier.isShielding && Math.random() < 0.28) {
        this.showEventBanner('🛡️ PROTEGEU A BOLA!', 1.2);
        return { executed: true, hitBall: false, shielded: true };
      }

      // BOLA ESPIRRA PARA O LADO!
      const spill = this.ball.spillLateral(tackler, carrier, false);
      carrier.stunTimer = 0.65;
      carrier.setShielding(false);

      this.showEventBanner('💥 DIVIDIDA! BOLA SOLTA!', 1.3);
      return {
        executed: true,
        hitBall: true,
        spillDirection: spill.direction,
        spillSpeed: spill.speed
      };
    }

    /**
     * CARRINHO (SLIDE TACKLE):
     * Maior alcance de deslize, anima o carrinho, espirra a bola com mais força, porém maior risco de falta.
     */
    executeSlideTackle(tackler) {
      if (!tackler || tackler.tackleCooldown > 0 || tackler.isTackling || tackler.isStandingTackle) {
        return { executed: false, reason: 'cooldown' };
      }

      const carrier = this.ball.currentOwner;
      const started = tackler.performSlideTackle();
      if (!started) return { executed: false, reason: 'cooldown' };

      if (carrier && carrier.teamId !== tackler.teamId) {
        const dist = Math.min(
          tackler.position.distanceTo(carrier.position),
          tackler.position.distanceTo(this.ball.position)
        );

        if (dist <= 3.1) {
          const tacklerFwd = tackler.getForwardVector();
          const carrierFwd = carrier.getForwardVector();
          const fromBehind = (tacklerFwd.x * carrierFwd.x + tacklerFwd.z * carrierFwd.z) > 0.65;

          if (Math.random() < (fromBehind ? 0.35 : 0.12)) {
            this.triggerFoul(tackler, carrier, true);
            return { executed: true, foul: true };
          }

          const spill = this.ball.spillLateral(tackler, carrier, true);
          carrier.stunTimer = 0.85;
          carrier.setShielding(false);
          this.showEventBanner('⚡ CARRINHO LIMPO! BOLA ESPIRRADA!', 1.4);
          return { executed: true, hitBall: true, spillDirection: spill.direction, spillSpeed: spill.speed };
        }
      } else if (this.ball.isFree && tackler.position.distanceTo(this.ball.position) <= 2.9) {
        const spill = this.ball.spillLateral(tackler, null, true);
        return { executed: true, hitBall: true, spillDirection: spill.direction, spillSpeed: spill.speed };
      }

      return { executed: true, hitBall: false };
    }

    triggerFoul(fouler, victim, isHard) {
      const foulX = victim.position.x;
      const foulZ = victim.position.z;
      const defendingGoalX = fouler.teamId === 0 ? -52.5 : 52.5;

      // Verifica se foi dentro da grande área (Pênalti!)
      const insidePenaltyBox = Math.abs(foulX - defendingGoalX) <= 16.5 && Math.abs(foulZ) <= 20.15;

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('long');
      }

      const attackingTeam = victim.teamId;
      const taker = attackingTeam === 0 ? (this.teamA[6] || this.teamA[5]) : (this.teamB[6] || this.teamB[5]);

      if (insidePenaltyBox) {
        const penX = defendingGoalX + (fouler.teamId === 0 ? 11.0 : -11.0);
        this.setupSetPiece('PÊNALTI!', attackingTeam, taker, penX, 0, true);
      } else {
        this.setupSetPiece(isHard ? '🟨 FALTA DURA!' : '⚠️ FALTA MARCADA!', attackingTeam, taker, foulX, foulZ, false);
      }
    }

    setupSetPiece(label, teamId, taker, x, z, isPenalty = false) {
      this.ball.reset(x, z);
      this.showEventBanner(label, 2.2);

      // Posiciona cobrador na bola e afasta marcadores
      if (taker) {
        taker.position.set(x + (teamId === 0 ? -0.9 : 0.9), 0, z);
        taker.velocity.set(0, 0, 0);
        this.ball.setOwner(taker);
        if (teamId === 0) this.selectControlledPlayer(taker);
      }

      // Afasta adversários pelo menos 9.15m na cobrança
      const opponents = teamId === 0 ? this.teamB : this.teamA;
      for (const opp of opponents) {
        if (opp.isGoalkeeper) continue;
        const d = opp.position.distanceTo(this.ball.position);
        if (d < 9.15) {
          const awayX = teamId === 0 ? 1 : -1;
          opp.position.x = Math.max(-48, Math.min(48, x + awayX * 9.5));
        }
      }

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.narrate(isPenalty ? 'Pênalti marcado! Atenção para a cobrança!' : label);
      }
    }

    initRadar() {
      if (typeof document === 'undefined') return;
      this.radarCanvas = document.getElementById('radar-canvas');
      if (this.radarCanvas) {
        this.radarCtx = this.radarCanvas.getContext('2d');
      }
    }

    update(dt) {
      if (!this.isPlaying || this.isPaused || this.isMatchOver) return;

      // Esconde banner de evento após duração
      if (this.eventBannerTimer > 0) {
        this.eventBannerTimer -= dt;
        if (this.eventBannerTimer <= 0 && typeof document !== 'undefined') {
          const el = document.getElementById('match-event-banner');
          if (el) el.classList.remove('show');
        }
      }

      // Processa abordagem automática de DIVIDIDA se o jogador clicou um pouco longe
      if (this.pendingTackleApproach) {
        const req = this.pendingTackleApproach;
        req.timer -= dt;
        const dist = req.tackler.position.distanceTo(this.ball.position);
        if (req.timer <= 0 || !this.ball.currentOwner || this.ball.currentOwner.teamId === req.tackler.teamId) {
          this.pendingTackleApproach = null;
        } else if (dist <= 2.2) {
          this.pendingTackleApproach = null;
          this.executeStandingTackle(req.tackler);
        } else {
          const dx = this.ball.position.x - req.tackler.position.x;
          const dz = this.ball.position.z - req.tackler.position.z;
          const len = Math.hypot(dx, dz) || 1;
          req.tackler.velocity.x = (dx / len) * 9.5;
          req.tackler.velocity.z = (dz / len) * 9.5;
          req.tackler.isSprinting = true;
        }
      }

      // Cronômetro oficial (1º e 2º tempos)
      if (!this.isGoalCelebration) {
        this.matchTime += dt * 18;
        const totalMinutes = Math.min(90, Math.floor(this.matchTime / 60));

        if (this.half === 1 && totalMinutes >= 45) {
          this.half = 2;
          this.showEventBanner('⏱️ INTERVALO! COMEÇA O 2º TEMPO!', 3.0);
          if (typeof document !== 'undefined') {
            const halfEl = document.getElementById('match-half');
            if (halfEl) halfEl.textContent = '2ºT';
          }
          this.resetKickoff();
        } else if (this.half === 2 && totalMinutes >= 90) {
          this.endMatch();
          return;
        }

        if (typeof document !== 'undefined') {
          const clockEl = document.getElementById('match-clock');
          if (clockEl) {
            const mins = String(totalMinutes).padStart(2, '0');
            clockEl.textContent = `${mins}:00`;
          }
        }
      }

      if (this.controlledPlayer && typeof document !== 'undefined') {
        const stamFill = document.getElementById('stamina-fill');
        if (stamFill) {
          stamFill.style.width = this.controlledPlayer.stats.stamina + '%';
        }
      }

      if (this.isGoalCelebration) {
        this.celebrationTimer -= dt;
        if (this.celebrationTimer <= 0) {
          this.resetKickoff();
        }
        return;
      }

      // 1. Detecção de Gol
      if (!this.ball.isInGoal) {
        if (this.ball.position.x > 52.5 && Math.abs(this.ball.position.z) < 3.66 && this.ball.position.y < 2.44) {
          this.onGoal(0, this.ball.lastOwner || this.controlledPlayer);
          return;
        } else if (this.ball.position.x < -52.5 && Math.abs(this.ball.position.z) < 3.66 && this.ball.position.y < 2.44) {
          this.onGoal(1, this.ball.lastOwner || this.teamB[6]);
          return;
        }
      }

      // 2. Detecção de Linhas (Lateral, Escanteio, Tiro de Meta)
      this.checkOutOfBounds();

      // 3. Disputa de Posse (obedecendo trava de bola solta após dividida)
      this.checkBallPossession();

      // 4. Atualiza botões contextuais Ataque / Defesa na tela
      this.syncContextualUI();

      this.renderRadar();
    }

    checkOutOfBounds() {
      if (this.ball.isInGoal) return;

      const x = this.ball.position.x;
      const z = this.ball.position.z;
      const lastTeam = this.ball.lastTouchTeam !== null ? this.ball.lastTouchTeam : 0;
      const restartingTeam = 1 - lastTeam;

      // Lateral (Linha lateral Z > 34 ou Z < -34)
      if (Math.abs(z) > 34.4) {
        const clampedX = Math.max(-50, Math.min(50, x));
        const edgeZ = z > 0 ? 33.4 : -33.4;
        const taker = restartingTeam === 0 ? this.teamA[2] : this.teamB[2];
        this.setupSetPiece('🚩 LATERAL!', restartingTeam, taker, clampedX, edgeZ, false);
        return;
      }

      // Linha de fundo (X > 52.5 ou X < -52.5 fora da meta)
      if (x > 52.8 || x < -52.8) {
        const isRightSide = x > 0;
        const defendingTeam = isRightSide ? 1 : 0;

        if (lastTeam === defendingTeam) {
          // Escanteio!
          const attackingTeam = 1 - defendingTeam;
          const cornerX = isRightSide ? 51.8 : -51.8;
          const cornerZ = z >= 0 ? 33.2 : -33.2;
          const taker = attackingTeam === 0 ? this.teamA[5] : this.teamB[5];
          this.setupSetPiece('🚩 ESCANTEIO!', attackingTeam, taker, cornerX, cornerZ, false);
        } else {
          // Tiro de Meta!
          const gk = defendingTeam === 0 ? this.teamA[0] : this.teamB[0];
          const gkX = isRightSide ? 48.0 : -48.0;
          this.setupSetPiece('🧤 TIRO DE META!', defendingTeam, gk, gkX, 0, false);
        }
      }
    }

    checkBallPossession() {
      if (this.isGoalCelebration) return;
      if (this.ball.currentOwner) return; // Posse só muda se a bola ficar livre (via passe, chute ou dividida!)

      const allPlayers = [...this.teamA, ...this.teamB];
      let closest = null;
      let minDist = 999;

      for (const p of allPlayers) {
        if (!this.ball.canBeClaimedBy(p)) continue;
        const d = p.position.distanceTo(this.ball.position);
        if (d < minDist) {
          minDist = d;
          closest = p;
        }
      }

      if (closest && minDist < 1.1 && this.ball.position.y < 1.45) {
        this.ball.setOwner(closest);
        if (closest.teamId === 0 && this.controlledPlayer !== closest) {
          this.selectControlledPlayer(closest);
        }
      }
    }

    syncContextualUI() {
      if (typeof document === 'undefined') return;
      const mode = this.getMatchMode();
      if (mode === this.lastUiMode) return;
      this.lastUiMode = mode;

      const attackCluster = document.getElementById('attack-buttons');
      const defenseCluster = document.getElementById('defense-buttons');
      const modeBadge = document.getElementById('control-mode-badge');

      if (attackCluster) attackCluster.style.display = mode === 'attack' ? 'block' : 'none';
      if (defenseCluster) defenseCluster.style.display = mode === 'defense' ? 'block' : 'none';
      if (modeBadge) {
        modeBadge.textContent = mode === 'attack' ? '⚔️ ATAQUE' : '🛡️ DEFESA';
        modeBadge.className = 'mode-badge ' + mode;
      }
    }

    onGoal(scoringTeam, scorer) {
      this.ball.isInGoal = true;
      this.isGoalCelebration = true;
      this.celebrationTimer = 4.5;

      const homeData = this.teamsDb[this.homeTeamKey];
      const awayData = this.teamsDb[this.awayTeamKey];
      const scoringClub = scoringTeam === 0 ? homeData : awayData;

      if (scorer) scorer.performCelebration();

      if (scoringTeam === 0) {
        this.scoreA++;
        if (typeof document !== 'undefined') {
          const el = document.getElementById('score-a');
          if (el) el.textContent = this.scoreA;
        }
      } else {
        this.scoreB++;
        if (typeof document !== 'undefined') {
          const el = document.getElementById('score-b');
          if (el) el.textContent = this.scoreB;
        }
      }

      if (typeof document !== 'undefined') {
        const goalBanner = document.getElementById('goal-banner');
        const scorerEl = document.getElementById('goal-scorer');
        if (goalBanner) {
          goalBanner.classList.add('show');
          if (scorerEl) {
            const scorerName = scorer ? scorer.name.toUpperCase() : 'CRAQUE';
            scorerEl.textContent = `GOL DO ${scoringClub.name.toUpperCase()}! ${scorerName}! ⚽🔥`;
          }
        }
      }

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('long');
        window.AudioManager.playGoalCheer();
        const scorerName = scorer ? scorer.name : 'do camisa 10';
        window.AudioManager.narrate(`É gol! Goooool do ${scoringClub.name}! Golaço espetacular de ${scorerName}! Que pintura!`);
      }
    }

    endMatch() {
      this.isMatchOver = true;
      this.isPlaying = false;
      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('triple');
        window.AudioManager.narrate(`Fim de jogo! Placar final: ${this.scoreA} a ${this.scoreB}!`);
      }
      if (typeof document !== 'undefined') {
        const ftModal = document.getElementById('fulltime-modal');
        const ftScore = document.getElementById('fulltime-score');
        const homeData = this.teamsDb[this.homeTeamKey];
        const awayData = this.teamsDb[this.awayTeamKey];
        if (ftScore && homeData && awayData) {
          ftScore.textContent = `${homeData.shortName} ${this.scoreA} x ${this.scoreB} ${awayData.shortName}`;
        }
        if (ftModal) ftModal.style.display = 'flex';
      }
    }

    resetKickoff() {
      this.isGoalCelebration = false;
      this.pendingTackleApproach = null;
      this.ball.reset(0, 0);

      if (typeof document !== 'undefined') {
        const goalBanner = document.getElementById('goal-banner');
        if (goalBanner) goalBanner.classList.remove('show');
      }

      this.teamA.forEach(p => {
        p.position.copy(p.homePos);
        p.velocity.set(0, 0, 0);
        p.stunTimer = 0;
        p.tackleCooldown = 0;
        p.isCelebrating = false;
        p.setShielding(false);
        p.setIntercepting(false);
      });

      this.teamB.forEach(p => {
        p.position.copy(p.homePos);
        p.velocity.set(0, 0, 0);
        p.stunTimer = 0;
        p.tackleCooldown = 0;
        p.isCelebrating = false;
        p.setShielding(false);
        p.setIntercepting(false);
      });

      const kickoffPlayer = this.teamA[5] || this.teamA[1];
      this.selectControlledPlayer(kickoffPlayer);
      if (kickoffPlayer) kickoffPlayer.position.set(-1.0, 0, 0);

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('short');
      }
    }

    renderRadar() {
      if (!this.radarCtx || !this.radarCanvas) return;
      const ctx = this.radarCtx;
      const w = this.radarCanvas.width;
      const h = this.radarCanvas.height;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(6, 15, 28, 0.82)';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.beginPath();
      ctx.moveTo(w / 2, 4);
      ctx.lineTo(w / 2, h - 4);
      ctx.stroke();

      const toRadarX = (x) => ((x + 52.5) / 105) * (w - 12) + 6;
      const toRadarY = (z) => ((z + 34) / 68) * (h - 12) + 6;

      const homeData = this.teamsDb[this.homeTeamKey];
      const awayData = this.teamsDb[this.awayTeamKey];
      const colorA = homeData ? '#' + homeData.colors.primary.toString(16).padStart(6, '0') : '#00ff88';
      const colorB = awayData ? '#' + awayData.colors.primary.toString(16).padStart(6, '0') : '#38bdf8';

      this.teamA.forEach(p => {
        ctx.beginPath();
        ctx.arc(toRadarX(p.position.x), toRadarY(p.position.z), p === this.controlledPlayer ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = p === this.controlledPlayer ? '#00ff88' : colorA;
        ctx.fill();
      });

      this.teamB.forEach(p => {
        ctx.beginPath();
        ctx.arc(toRadarX(p.position.x), toRadarY(p.position.z), 2.6, 0, Math.PI * 2);
        ctx.fillStyle = colorB;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(toRadarX(this.ball.position.x), toRadarY(this.ball.position.z), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }

  if (typeof window !== 'undefined') window.MatchManager = MatchManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = MatchManager;
})(typeof window !== 'undefined' ? window : globalThis);

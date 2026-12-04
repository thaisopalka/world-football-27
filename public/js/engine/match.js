// SOCCER STARS 2027 - PRIME Match Rules, Referee, Cards, Substitutions, Penalties & Dividida Engine
// Preserva toda a física da Dividida e adiciona: Juiz 3D, Cartão Amarelo/Vermelho (2 amarelos = expulsão + 1 rodada suspenso),
// Substituições em jogo, Disputa de Pênaltis (com piada do Cartão de Crédito!) e suporte 2 Players

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

  class MatchManager {
    constructor(scene, ball, teamsDb = null, profileManager = null) {
      this.scene = scene;
      this.ball = ball;
      this.teamsDb = teamsDb || (typeof TEAMS_DATABASE !== 'undefined' ? TEAMS_DATABASE : globalScope.TEAMS_DATABASE);
      this.profileManager = profileManager;

      this.scoreA = 0;
      this.scoreB = 0;
      this.matchTime = 0;
      this.half = 1;
      this.isPlaying = true;
      this.isPaused = false;
      this.isMatchOver = false;
      this.isGoalCelebration = false;
      this.celebrationTimer = 0;
      this.eventBannerTimer = 0;

      // Modo de jogo e torneio
      this.isTwoPlayer = false;
      this.isKnockout = false;
      this.activeTournamentMatchId = null;

      // Árbitro 3D e histórico disciplinar
      const RefClass = (typeof Referee !== 'undefined' ? Referee : globalScope.Referee);
      this.referee = (this.scene && RefClass) ? new RefClass(this.scene) : null;
      this.cardOverlayTimer = 0;

      // Disputa de Pênaltis
      this.penaltyMode = false;
      this.penaltyState = {
        active: false,
        turnTeam: 0, // 0 = Casa, 1 = Fora
        kicksA: [],
        kicksB: [],
        scoreA: 0,
        scoreB: 0,
        round: 1,
        waitingNext: false
      };

      // Abordagem automática da Dividida, saída de bola e Cobrança de Falta (Bater Falta)
      this.pendingTackleApproach = null;
      this.kickoffGraceTimer = 0;
      this.freeKickMode = false;
      this.freeKickState = null;
      this.freeKickAimGroup = null;

      this.homeTeamKey = 'flamengo';
      this.awayTeamKey = 'realmadrid';
      this.customLineupA = null;

      this.teamA = [];
      this.teamB = [];
      this.benchA = [];
      this.benchB = [];
      this.subsUsedA = 0;
      this.subsUsedB = 0;

      this.controlledPlayer = null;
      this.controlledPlayerB = null;
      this.lastUiMode = null;

      this.initTeams();
      this.initRadar();
    }

    loadTeams(homeKey, awayKey, options = {}) {
      this.homeTeamKey = homeKey;
      this.awayTeamKey = awayKey;
      this.isTwoPlayer = !!options.isTwoPlayer;
      this.isKnockout = !!options.isKnockout;
      this.activeTournamentMatchId = options.tournamentMatchId || null;

      const uiLineup = (typeof window !== 'undefined' && window.UIState && window.UIState.customLineups)
        ? window.UIState.customLineups[homeKey]
        : null;
      this.customLineupA = options.customLineup || uiLineup || null;

      this.teamA.forEach(p => p.destroy());
      this.teamB.forEach(p => p.destroy());
      this.teamA = [];
      this.teamB = [];
      this.subsUsedA = 0;
      this.subsUsedB = 0;

      this.scoreA = 0;
      this.scoreB = 0;
      this.matchTime = 0;
      this.half = 1;
      this.isMatchOver = false;
      this.isPaused = false;
      this.isPlaying = true;
      this.penaltyMode = false;
      this.penaltyState.active = false;
      this.freeKickMode = false;
      this.freeKickState = null;
      this.hideFreeKickUI();
      this.pendingTackleApproach = null;

      if (typeof document !== 'undefined') {
        const scoreAEl = document.getElementById('score-a');
        const scoreBEl = document.getElementById('score-b');
        const halfEl = document.getElementById('match-half');
        const ftModal = document.getElementById('fulltime-modal');
        const penModal = document.getElementById('penalty-modal');
        if (scoreAEl) scoreAEl.textContent = '0';
        if (scoreBEl) scoreBEl.textContent = '0';
        if (halfEl) halfEl.textContent = '1ºT';
        if (ftModal) ftModal.style.display = 'none';
        if (penModal) penModal.style.display = 'none';
      }

      // Consome suspensões antigas após escalar
      this.initTeams();
      if (this.profileManager) {
        this.profileManager.consumeSuspensionsForTeam(this.homeTeamKey);
        this.profileManager.consumeSuspensionsForTeam(this.awayTeamKey);
      }

      const home = this.teamsDb[this.homeTeamKey];
      const away = this.teamsDb[this.awayTeamKey];
      if (typeof window !== 'undefined' && window.AudioManager && home && away) {
        window.AudioManager.narrate(`Começa o jogão no Soccer Stars 2027! ${home.name} contra ${away.name}!`);
      }

      this.resetKickoff();
    }

    initTeams() {
      const baseHomeData = this.teamsDb[this.homeTeamKey] || this.teamsDb.flamengo;
      const homeData = this.customLineupA
        ? {
            ...baseHomeData,
            roster: this.customLineupA.roster.map(r => ({ ...r })),
            subs: this.customLineupA.subs.map(s => ({ ...s }))
          }
        : baseHomeData;
      const awayData = this.teamsDb[this.awayTeamKey] || this.teamsDb.realmadrid;

      this.benchA = (homeData.subs || []).map(s => ({ ...s, used: false }));
      this.benchB = (awayData.subs || []).map(s => ({ ...s, used: false }));
      this.updateSubsBadge();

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

      const buildSide = (teamData, teamKey, teamId, bench, targetArray) => {
        teamData.roster.forEach(p => {
          let config = { ...p };
          // Verifica se o titular está suspenso por cartão vermelho na rodada anterior
          if (this.profileManager && this.profileManager.isSuspended(teamKey, p.name)) {
            const replacement = bench.find(b => !b.used);
            if (replacement) {
              replacement.used = true;
              config = { ...config, name: replacement.name, number: replacement.number, speed: replacement.speed, shooting: replacement.shooting };
              this.showEventBanner(`🟥 ${p.name} suspenso! Entrou ${replacement.name}!`, 3.0);
            }
          }
          // Time B joga do lado direito (X positivo) virado para a esquerda
          const xPos = teamId === 0 ? -Math.abs(config.x) : Math.abs(config.x);
          const zPos = teamId === 0 ? config.z : -config.z;
          const pl = new PlayerClass(this.scene, {
            ...config,
            x: xPos,
            z: zPos,
            teamId,
            teamData
          });
          targetArray.push(pl);
        });
      };

      buildSide(homeData, this.homeTeamKey, 0, this.benchA, this.teamA);
      buildSide(awayData, this.awayTeamKey, 1, this.benchB, this.teamB);

      const starIdxA = homeData.roster.findIndex(r => r.isStar);
      this.selectControlledPlayer(this.teamA[starIdxA !== -1 ? starIdxA : 6]);

      if (this.isTwoPlayer) {
        const starIdxB = awayData.roster.findIndex(r => r.isStar);
        this.selectControlledPlayerB(this.teamB[starIdxB !== -1 ? starIdxB : 6]);
      } else {
        this.controlledPlayerB = null;
      }
    }

    selectControlledPlayer(player) {
      if (!player || player.isExpelled) return;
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

    selectControlledPlayerB(player) {
      if (!player || player.isExpelled) return;
      if (this.controlledPlayerB) {
        this.controlledPlayerB.setControlled(false);
      }
      this.controlledPlayerB = player;
      this.controlledPlayerB.setControlled(true);
    }

    switchPlayer(teamId = 0) {
      const team = teamId === 0 ? this.teamA : this.teamB;
      const current = teamId === 0 ? this.controlledPlayer : this.controlledPlayerB;
      let closest = null;
      let minDist = 999;
      for (const p of team) {
        if (p.isGoalkeeper || p.isExpelled || p === current) continue;
        const d = p.position.distanceTo(this.ball.position);
        if (d < minDist) {
          minDist = d;
          closest = p;
        }
      }
      if (closest) {
        if (teamId === 0) {
          this.pendingTackleApproach = null;
          this.selectControlledPlayer(closest);
        } else {
          this.selectControlledPlayerB(closest);
        }
      }
    }

    // SUBSTITUIÇÃO DURANTE A PARTIDA
    substitutePlayer(teamId, starterIndex, benchIndex) {
      const team = teamId === 0 ? this.teamA : this.teamB;
      const bench = teamId === 0 ? this.benchA : this.benchB;
      const sub = bench[benchIndex];
      const outPlayer = team[starterIndex];

      if (!sub || sub.used || !outPlayer || outPlayer.isGoalkeeper || outPlayer.isExpelled) {
        return { ok: false, message: 'Substituição indisponível.' };
      }

      const oldName = outPlayer.name;
      sub.used = true;
      outPlayer.name = sub.name;
      outPlayer.number = sub.number;
      outPlayer.stats.speed = sub.speed || 86;
      outPlayer.stats.shooting = sub.shooting || 84;
      outPlayer.stats.stamina = 100;
      outPlayer.danceStyle = sub.dance || 'samba';
      outPlayer.yellowCards = 0;

      if (teamId === 0) this.subsUsedA++;
      else this.subsUsedB++;

      this.updateSubsBadge();
      if (outPlayer === this.controlledPlayer) this.selectControlledPlayer(outPlayer);
      this.showEventBanner(`🔄 SUBSTITUIÇÃO: Sai ${oldName} ➔ Entra ${sub.name}!`, 2.6);
      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.narrate(`Substituição! Sai ${oldName} e entra ${sub.name} com fôlego total!`);
      }
      return { ok: true, outName: oldName, inName: sub.name };
    }

    getMatchMode(teamId = 0) {
      if (this.ball.currentOwner) {
        return this.ball.currentOwner.teamId === teamId ? 'attack' : 'defense';
      }
      let minMine = 999;
      let minOpp = 999;
      const myTeam = teamId === 0 ? this.teamA : this.teamB;
      const oppTeam = teamId === 0 ? this.teamB : this.teamA;
      for (const p of myTeam) {
        if (p.isExpelled) continue;
        const d = p.position.distanceTo(this.ball.position);
        if (d < minMine) minMine = d;
      }
      for (const p of oppTeam) {
        if (p.isExpelled) continue;
        const d = p.position.distanceTo(this.ball.position);
        if (d < minOpp) minOpp = d;
      }
      return minMine <= minOpp + 1.2 ? 'attack' : 'defense';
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

    showRefereeCardUI(cardType, title, subtitle) {
      this.cardOverlayTimer = 2.8;
      if (typeof document !== 'undefined') {
        const box = document.getElementById('referee-card-popup');
        const badge = document.getElementById('referee-card-visual');
        const tEl = document.getElementById('referee-card-title');
        const sEl = document.getElementById('referee-card-sub');
        if (box && badge && tEl && sEl) {
          badge.className = 'ref-card-icon ' + cardType;
          badge.textContent = cardType === 'red' ? '🟥' : (cardType === 'credit' ? '💳' : '🟨');
          tEl.textContent = title;
          sEl.textContent = subtitle;
          box.classList.add('show');
        }
      }
    }

    /**
     * SISTEMA DISCIPLINAR DO ÁRBITRO:
     * - Amarelo: 2º amarelo = expulsão imediata + 1 rodada suspenso!
     * - Vermelho direto (falta grave): expulsão imediata + 1 rodada suspenso!
     */
    issueCard(player, severity = 'yellow') {
      if (!player || player.isExpelled) return { card: 'none' };
      const teamKey = player.teamId === 0 ? this.homeTeamKey : this.awayTeamKey;

      if (severity === 'red') {
        player.expel();
        if (this.referee) this.referee.showCard('red', player.position);
        if (this.profileManager) this.profileManager.addSuspension(teamKey, player.name);

        if (player === this.controlledPlayer) this.switchPlayer(0);
        if (player === this.controlledPlayerB) this.switchPlayer(1);

        this.showRefereeCardUI('red', 'CARTÃO VERMELHO DIRETO!', `${player.name} EXPULSO por falta grave! (1 jogo suspenso)`);
        this.showEventBanner(`🟥 VERMELHO DIRETO! ${player.name} EXPULSO!`, 3.0);
        if (typeof window !== 'undefined' && window.AudioManager) {
          window.AudioManager.narrate(`Cartão vermelho direto! ${player.name} está expulso de campo e suspenso do próximo jogo!`);
        }
        return { card: 'red', expelled: true, suspended: true };
      }

      // Cartão Amarelo
      player.yellowCards += 1;
      if (player.yellowCards >= 2) {
        player.expel();
        if (this.referee) this.referee.showCard('red', player.position);
        if (this.profileManager) this.profileManager.addSuspension(teamKey, player.name);

        if (player === this.controlledPlayer) this.switchPlayer(0);
        if (player === this.controlledPlayerB) this.switchPlayer(1);

        this.showRefereeCardUI('red', '2º AMARELO = EXPULSO!', `${player.name} levou 2 amarelos! Fora de campo e suspenso 1 rodada!`);
        this.showEventBanner(`🟨🟥 EXPULSO! ${player.name} (2º Amarelo)!`, 3.0);
        if (typeof window !== 'undefined' && window.AudioManager) {
          window.AudioManager.narrate(`Segundo cartão amarelo! Vermelho para ${player.name}! Está expulso!`);
        }
        return { card: 'second_yellow_red', expelled: true, suspended: true };
      }

      if (this.referee) this.referee.showCard('yellow', player.position);
      this.showRefereeCardUI('yellow', 'CARTÃO AMARELO!', `${player.name} foi advertido! Mais um e vai pro chuveiro!`);
      this.showEventBanner(`🟨 CARTÃO AMARELO para ${player.name}!`, 2.4);
      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.narrate(`Cartão amarelo para ${player.name}!`);
      }
      return { card: 'yellow', expelled: false, yellowCount: player.yellowCards };
    }

    /**
     * MECÂNICA DA DIVIDIDA (PRIORIDADE MÁXIMA - PRESERVADA E INTEGRADA COM ÁRBITRO)
     */
    executeStandingTackle(tackler) {
      if (!tackler || tackler.isExpelled || tackler.tackleCooldown > 0 || tackler.isTackling || tackler.isStandingTackle) {
        return { executed: false, reason: 'cooldown' };
      }

      const carrier = this.ball.currentOwner;
      if (!carrier || carrier.teamId === tackler.teamId) {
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

      if (effectiveDist > 2.35 && effectiveDist <= 9.0) {
        this.pendingTackleApproach = { tackler, target: carrier, isSlide: false, timer: 0.9 };
        return { executed: false, approaching: true };
      }

      if (effectiveDist > 9.0) {
        tackler.performStandingTackle();
        return { executed: true, hitBall: false, reason: 'too_far' };
      }

      const started = tackler.performStandingTackle();
      if (!started) return { executed: false, reason: 'cooldown' };

      const tacklerFwd = tackler.getForwardVector();
      const carrierFwd = carrier.getForwardVector();
      const alignment = tacklerFwd.x * carrierFwd.x + tacklerFwd.z * carrierFwd.z;
      const shieldingPenalty = carrier.isShielding ? 0.35 : 0.0;
      const foulChance = (alignment > 0.72 ? 0.16 : 0.03) + (shieldingPenalty * 0.15);

      if (Math.random() < foulChance) {
        this.triggerFoul(tackler, carrier, false, alignment > 0.78);
        return { executed: true, foul: true };
      }

      if (carrier.isShielding && Math.random() < 0.28) {
        this.showEventBanner('🛡️ PROTEGEU A BOLA!', 1.2);
        return { executed: true, hitBall: false, shielded: true };
      }

      const spill = this.ball.spillLateral(tackler, carrier, false);
      carrier.stunTimer = 0.65;
      carrier.setShielding(false);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(32); } catch (err) {}
      }

      this.showEventBanner('💥 DIVIDIDA! BOLA SOLTA!', 1.3);
      return {
        executed: true,
        hitBall: true,
        spillDirection: spill.direction,
        spillSpeed: spill.speed
      };
    }

    executeSlideTackle(tackler) {
      if (!tackler || tackler.isExpelled || tackler.tackleCooldown > 0 || tackler.isTackling || tackler.isStandingTackle) {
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

          if (Math.random() < (fromBehind ? 0.38 : 0.12)) {
            this.triggerFoul(tackler, carrier, true, fromBehind);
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

    triggerFoul(fouler, victim, isHard, fromBehind = false) {
      const foulX = victim.position.x;
      const foulZ = victim.position.z;
      const defendingGoalX = fouler.teamId === 0 ? -52.5 : 52.5;
      const insidePenaltyBox = Math.abs(foulX - defendingGoalX) <= 16.5 && Math.abs(foulZ) <= 20.15;

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('long');
      }

      // Falta grave (carrinho violento por trás ou falta dura impedindo chance clara) = Vermelho Direto!
      if ((isHard && fromBehind) || (insidePenaltyBox && isHard)) {
        this.issueCard(fouler, 'red');
      } else if (isHard || fromBehind || Math.random() < 0.55) {
        this.issueCard(fouler, 'yellow');
      }

      const attackingTeam = victim.teamId;
      const teamArr = attackingTeam === 0 ? this.teamA : this.teamB;
      const taker = teamArr.find(p => p.isStar && !p.isGoalkeeper && !p.isExpelled)
        || teamArr.find(p => !p.isGoalkeeper && !p.isExpelled)
        || teamArr[0];

      if (insidePenaltyBox) {
        const penX = defendingGoalX + (fouler.teamId === 0 ? 11.0 : -11.0);
        this.setupSetPiece('⚽ PÊNALTI MARCADO!', attackingTeam, taker, penX, 0, true);
      } else {
        this.startFreeKick(attackingTeam, taker, foulX, foulZ, isHard ? '⚠️ FALTA GRAVE!' : '🎯 FALTA! BATER FALTA!');
      }
    }

    hideFreeKickUI() {
      if (this.freeKickAimGroup) this.freeKickAimGroup.visible = false;
      if (typeof document !== 'undefined') {
        const fkBox = document.getElementById('freekick-overlay');
        if (fkBox) fkBox.style.display = 'none';
      }
    }

    updateFreeKickAimMesh() {
      if (!this.scene || !this.freeKickState || typeof THREE_REF === 'undefined') return;
      if (!this.freeKickAimGroup) {
        this.freeKickAimGroup = new THREE_REF.Group();
        const shaft = new THREE_REF.Mesh(
          new THREE_REF.PlaneGeometry(0.45, 7.5),
          new THREE_REF.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.78, side: THREE_REF.DoubleSide })
        );
        shaft.rotation.x = -Math.PI / 2;
        shaft.rotation.z = Math.PI / 2;
        shaft.position.set(3.8, 0.06, 0);

        const headShape = new THREE_REF.Shape();
        headShape.moveTo(0, -0.6);
        headShape.lineTo(1.2, 0);
        headShape.lineTo(0, 0.6);
        headShape.closePath();
        const tip = new THREE_REF.Mesh(
          new THREE_REF.ShapeGeometry(headShape),
          new THREE_REF.MeshBasicMaterial({ color: 0xfacc15, side: THREE_REF.DoubleSide })
        );
        tip.rotation.x = -Math.PI / 2;
        tip.position.set(7.5, 0.07, 0);
        this.freeKickAimGroup.add(shaft, tip);
        this.scene.add(this.freeKickAimGroup);
      }

      const st = this.freeKickState;
      const goalX = st.teamId === 0 ? 52.5 : -52.5;
      const targetZ = st.aimOffset * 3.55;
      const angle = Math.atan2(targetZ - st.z, goalX - st.x);
      this.freeKickAimGroup.position.set(st.x, 0, st.z);
      this.freeKickAimGroup.rotation.y = -angle;
      this.freeKickAimGroup.visible = (st.teamId === 0);
    }

    startFreeKick(teamId, taker, x, z, bannerText = '🎯 COBRANÇA DE FALTA!') {
      const fkX = Math.max(-46, Math.min(46, x));
      const fkZ = Math.max(-30, Math.min(30, z));
      const goalX = teamId === 0 ? 52.5 : -52.5;
      const atkDir = teamId === 0 ? 1 : -1;

      this.ball.reset(fkX, fkZ);
      this.ball.setOwner(null);
      this.ball.velocity.set(0, 0, 0);

      const chosenTaker = taker && !taker.isExpelled ? taker : ((teamId === 0 ? this.teamA : this.teamB).find(p => !p.isGoalkeeper && !p.isExpelled));
      if (chosenTaker) {
        chosenTaker.position.set(fkX - atkDir * 1.4, 0, fkZ);
        chosenTaker.velocity.set(0, 0, 0);
        chosenTaker.heading = Math.atan2(0 - fkZ, goalX - fkX);
        if (teamId === 0) this.selectControlledPlayer(chosenTaker);
      }

      // Monta a barreira de 3 jogadores a 9.15m na linha entre bola e gol!
      const opponents = (teamId === 0 ? this.teamB : this.teamA).filter(p => !p.isGoalkeeper && !p.isExpelled);
      const gk = (teamId === 0 ? this.teamB[0] : this.teamA[0]);
      const toGoalX = goalX - fkX;
      const toGoalZ = 0 - fkZ;
      const distGoal = Math.hypot(toGoalX, toGoalZ) || 1;
      const dirX = toGoalX / distGoal;
      const dirZ = toGoalZ / distGoal;
      const perpX = -dirZ;
      const perpZ = dirX;

      const wallDist = Math.min(9.15, Math.max(4.5, distGoal - 4.0));
      const wallPlayers = opponents.slice(0, 3);
      wallPlayers.forEach((wp, i) => {
        const offset = (i - 1) * 0.92;
        wp.position.set(
          Math.max(-49, Math.min(49, fkX + dirX * wallDist + perpX * offset)),
          0,
          Math.max(-32, Math.min(32, fkZ + dirZ * wallDist + perpZ * offset))
        );
        wp.velocity.set(0, 0, 0);
        wp.heading = Math.atan2(-dirZ, -dirX);
      });

      // Demais defensores afastados da barreira
      opponents.slice(3).forEach((opp, idx) => {
        opp.position.set(Math.max(-47, Math.min(47, fkX + atkDir * (11 + idx * 2))), 0, (idx % 2 === 0 ? 1 : -1) * 10);
        opp.velocity.set(0, 0, 0);
      });

      // Goleiro posicionado cobrindo o canto oposto
      if (gk && !gk.isExpelled) {
        gk.position.set(goalX - atkDir * 1.2, 0, fkZ >= 0 ? -1.4 : 1.4);
        gk.velocity.set(0, 0, 0);
        gk.heading = teamId === 0 ? Math.PI : 0;
      }

      this.freeKickMode = true;
      this.freeKickState = {
        teamId,
        taker: chosenTaker,
        x: fkX,
        z: fkZ,
        aimOffset: fkZ >= 0 ? -0.45 : 0.45,
        wallPlayers,
        aiTimer: 1.35
      };

      this.updateFreeKickAimMesh();
      this.showEventBanner(bannerText, 2.4);

      if (typeof document !== 'undefined') {
        const fkBox = document.getElementById('freekick-overlay');
        if (fkBox) fkBox.style.display = teamId === 0 ? 'flex' : 'none';
      }
      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.narrate(teamId === 0 ? 'Falta marcada! Capricha na batida por cima da barreira!' : 'Falta perigosa para o adversário! Atenção barreira!');
      }
    }

    startPracticeFreeKick() {
      this.isPaused = false;
      this.isMatchOver = false;
      this.penaltyMode = false;
      const taker = this.teamA.find(p => p.isStar && !p.isGoalkeeper && !p.isExpelled)
        || this.teamA.find(p => !p.isGoalkeeper && !p.isExpelled)
        || this.teamA[0];
      // Posiciona outros colegas do time A prontos para rebote ou toque ensaiado
      this.teamA.forEach((p, idx) => {
        if (p === taker || p.isGoalkeeper || p.isExpelled) return;
        p.position.set(22 + (idx % 2) * 5, 0, (idx % 2 === 0 ? -10 : 10));
        p.velocity.set(0, 0, 0);
      });
      this.startFreeKick(0, taker, 28, -3.5, '🎯 BATER FALTA! CAPRICHA NO ÂNGULO!');
    }

    adjustFreeKickAim(delta) {
      if (!this.freeKickMode || !this.freeKickState) return;
      this.freeKickState.aimOffset = Math.max(-1.0, Math.min(1.0, this.freeKickState.aimOffset + delta));
      this.updateFreeKickAimMesh();
    }

    executeFreeKick(style = 'curve') {
      if (!this.freeKickMode || !this.freeKickState) return;
      const st = this.freeKickState;
      const taker = st.taker;
      const goalX = st.teamId === 0 ? 52.5 : -52.5;
      const teamArr = st.teamId === 0 ? this.teamA : this.teamB;

      this.freeKickMode = false;
      this.freeKickState = null;
      this.hideFreeKickUI();

      // Barreira salta tentando interceptar
      if (style !== 'pass' && Array.isArray(st.wallPlayers)) {
        st.wallPlayers.forEach(wp => { if (wp && !wp.isExpelled) wp.performHeader(); });
      }

      if (style === 'pass') {
        const mate = teamArr.find(p => p !== taker && !p.isGoalkeeper && !p.isExpelled);
        if (mate) {
          if (taker) taker.performPass();
          this.ball.pass(mate.position, 1.0, false, taker);
          if (st.teamId === 0) this.selectControlledPlayer(mate);
          return;
        }
      }

      const targetZ = st.aimOffset * 3.55;
      const targetY = style === 'power' ? 1.05 : 1.75;
      const goalTarget = new THREE_REF.Vector3(goalX, targetY, targetZ);
      const shootDir = goalTarget.sub(this.ball.position).normalize();

      if (taker) taker.performShoot();
      if (style === 'power') {
        this.ball.kick(shootDir, 0.96, 0.14, st.aimOffset * 0.4, true, taker);
        this.showEventBanner('⚡ BOMBA NA FALTA!', 1.5);
      } else {
        const curveSpin = st.aimOffset >= 0 ? -1.55 : 1.55;
        this.ball.kick(shootDir, 0.84, 0.34, curveSpin, false, taker);
        this.showEventBanner('🌀 BATIDA COLOCADA NA FALTA!', 1.5);
      }
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(25); } catch (err) {}
      }
    }

    setupSetPiece(label, teamId, taker, x, z, isPenalty = false) {
      this.ball.reset(x, z);
      this.showEventBanner(label, 2.2);

      if (taker && !taker.isExpelled) {
        taker.position.set(x + (teamId === 0 ? -0.9 : 0.9), 0, z);
        taker.velocity.set(0, 0, 0);
        this.ball.setOwner(taker);
        if (teamId === 0) this.selectControlledPlayer(taker);
      }

      const opponents = teamId === 0 ? this.teamB : this.teamA;
      for (const opp of opponents) {
        if (opp.isGoalkeeper || opp.isExpelled) continue;
        const d = opp.position.distanceTo(this.ball.position);
        if (d < 9.15) {
          const awayX = teamId === 0 ? 1 : -1;
          opp.position.x = Math.max(-48, Math.min(48, x + awayX * 9.5));
        }
      }

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.narrate(isPenalty ? 'Pênalti! O juiz apontou para a marca da cal!' : label);
      }
    }

    // ====================================================
    // DISPUTA DE PÊNALTIS + PIADA DO CARTÃO DE CRÉDITO! 💳😂
    // ====================================================
    startPenaltyShootout(onComplete = null) {
      this.penaltyMode = true;
      this.isPaused = true;
      this.penaltyState = {
        active: true,
        turnTeam: 0,
        kicksA: [],
        kicksB: [],
        scoreA: 0,
        scoreB: 0,
        round: 1,
        waitingNext: false,
        onComplete
      };

      // O juiz mostra o CARTÃO DE CRÉDITO!
      if (this.referee) this.referee.showCard('credit', new THREE_REF.Vector3(0, 0, 0));
      this.showRefereeCardUI(
        'credit',
        'EMPATOU?! CARTÃO DE CRÉDITO! 💳😂',
        'O juiz puxou o Cartão de Crédito! Vai ter que pagar a fatura nos PÊNALTIS!'
      );
      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('triple');
        window.AudioManager.narrate('Empatou! O juiz puxou o cartão de crédito! Vai ter que pagar na disputa de pênaltis!');
      }

      if (typeof document !== 'undefined') {
        const modal = document.getElementById('penalty-modal');
        if (modal) {
          modal.style.display = 'flex';
          this.renderPenaltyUI();
        }
      }
    }

    takePenaltyKick(playerChoice, opponentChoice = null) {
      if (!this.penaltyState.active) return null;
      const st = this.penaltyState;

      // Escolhas possíveis: 'left' | 'center' | 'right'
      const dirs = ['left', 'center', 'right'];
      const team = st.turnTeam;
      const isUserShooting = (team === 0) || (team === 1 && this.isTwoPlayer);

      const shotDir = isUserShooting ? playerChoice : dirs[Math.floor(Math.random() * 3)];
      const keeperDive = opponentChoice || (team === 1 ? playerChoice : dirs[Math.floor(Math.random() * 3)]);

      const isGoal = shotDir !== keeperDive || Math.random() < 0.22; // Chute forte no ângulo pode vencer mesmo se adivinhar!

      if (team === 0) {
        st.kicksA.push(isGoal ? '⚽' : '❌');
        if (isGoal) st.scoreA++;
      } else {
        st.kicksB.push(isGoal ? '⚽' : '❌');
        if (isGoal) st.scoreB++;
      }

      if (typeof window !== 'undefined' && window.AudioManager) {
        if (isGoal) {
          window.AudioManager.playGoalCheer();
          window.AudioManager.narrate('Gooooool de pênalti! Cobrança perfeita!');
        } else {
          window.AudioManager.playPostHit();
          window.AudioManager.narrate('Defendeeeeeu o goleiro! Que defesaça!');
        }
      }

      // Avança turno
      if (st.turnTeam === 0) {
        st.turnTeam = 1;
      } else {
        st.turnTeam = 0;
        st.round++;
      }

      // Verifica se já há vencedor após 5 cobranças (ou antes por impossibilidade matemática)
      const kicksTakenA = st.kicksA.length;
      const kicksTakenB = st.kicksB.length;
      const diff = Math.abs(st.scoreA - st.scoreB);
      let finished = false;

      if (kicksTakenA >= 5 && kicksTakenB >= 5 && kicksTakenA === kicksTakenB && st.scoreA !== st.scoreB) {
        finished = true;
      } else if (kicksTakenA <= 5 && kicksTakenB <= 5) {
        const remA = 5 - kicksTakenA;
        const remB = 5 - kicksTakenB;
        if (st.scoreA > st.scoreB + remB || st.scoreB > st.scoreA + remA) {
          finished = true;
        }
      }

      if (finished) {
        st.active = false;
        this.penaltyMode = false;
        const winnerTeam = st.scoreA > st.scoreB ? 0 : 1;
        this.renderPenaltyUI(isGoal ? '⚽ GOOOL!' : '🧤 DEFENDEU!', winnerTeam);
        this.finishMatch(st.scoreA, st.scoreB);
        return { isGoal, finished: true, winnerTeam, scoreA: st.scoreA, scoreB: st.scoreB };
      }

      this.renderPenaltyUI(isGoal ? '⚽ GOOOL NA REDE!' : '🧤 DEFESA DO GOLEIRO!');
      return { isGoal, finished: false, scoreA: st.scoreA, scoreB: st.scoreB };
    }

    renderPenaltyUI(statusMsg = 'Escolha o canto para bater ou defender!', winnerTeam = null) {
      if (typeof document === 'undefined') return;
      const home = this.teamsDb[this.homeTeamKey];
      const away = this.teamsDb[this.awayTeamKey];
      const st = this.penaltyState;

      const scoreEl = document.getElementById('pen-scoreboard');
      const kicksAEl = document.getElementById('pen-kicks-a');
      const kicksBEl = document.getElementById('pen-kicks-b');
      const msgEl = document.getElementById('pen-status-msg');
      const btnsEl = document.getElementById('pen-action-buttons');

      if (scoreEl && home && away) {
        scoreEl.textContent = `${home.shortName} ${st.scoreA} x ${st.scoreB} ${away.shortName}`;
      }
      if (kicksAEl) kicksAEl.textContent = st.kicksA.join(' ') || '—';
      if (kicksBEl) kicksBEl.textContent = st.kicksB.join(' ') || '—';
      if (msgEl) {
        if (winnerTeam !== null) {
          const winName = winnerTeam === 0 ? home.name : away.name;
          msgEl.textContent = `🏆 VITÓRIA DO ${winName.toUpperCase()} NOS PÊNALTIS!`;
        } else {
          const turnLabel = st.turnTeam === 0 ? `VEZ DE BATER: ${home.shortName}` : `VEZ DE DEFENDER: ${home.shortName}`;
          msgEl.textContent = `${statusMsg} | ${turnLabel}`;
        }
      }
      if (btnsEl) {
        btnsEl.style.display = winnerTeam !== null ? 'none' : 'flex';
      }
    }

    updateSubsBadge() {
      if (typeof document === 'undefined') return;
      const badge = document.getElementById('hud-subs-count');
      if (badge) {
        const remaining = (this.benchA || []).filter(b => !b.used).length;
        badge.textContent = remaining;
      }
    }

    initRadar() {
      if (typeof document === 'undefined') return;
      this.radarCanvas = document.getElementById('radar-canvas');
      if (this.radarCanvas) this.radarCtx = this.radarCanvas.getContext('2d');
    }

    update(dt) {
      if (this.cardOverlayTimer > 0) {
        this.cardOverlayTimer -= dt;
        if (this.cardOverlayTimer <= 0 && typeof document !== 'undefined') {
          const box = document.getElementById('referee-card-popup');
          if (box) box.classList.remove('show');
        }
      }

      if (this.referee) {
        this.referee.update(dt, this.ball.position);
      }

      if (!this.isPlaying || this.isPaused || this.isMatchOver || this.penaltyMode) return;

      if (this.freeKickMode && this.freeKickState) {
        this.ball.velocity.set(0, 0, 0);
        if (this.freeKickState.teamId === 1) {
          this.freeKickState.aiTimer -= dt;
          if (this.freeKickState.aiTimer <= 0) {
            this.executeFreeKick(Math.random() < 0.6 ? 'curve' : 'power');
          }
        }
        this.renderRadar();
        return;
      }

      if (this.kickoffGraceTimer > 0) {
        this.kickoffGraceTimer = Math.max(0, this.kickoffGraceTimer - dt);
      }

      // Garante que o Player 1 sempre controle quem está com a bola no seu time (exceto goleiro)
      if (this.ball.currentOwner && this.ball.currentOwner.teamId === 0 && !this.ball.currentOwner.isGoalkeeper &&
          !this.ball.currentOwner.isExpelled && this.controlledPlayer !== this.ball.currentOwner) {
        this.selectControlledPlayer(this.ball.currentOwner);
      }

      if (this.eventBannerTimer > 0) {
        this.eventBannerTimer -= dt;
        if (this.eventBannerTimer <= 0 && typeof document !== 'undefined') {
          const el = document.getElementById('match-event-banner');
          if (el) el.classList.remove('show');
        }
      }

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
        if (stamFill) stamFill.style.width = this.controlledPlayer.stats.stamina + '%';
      }

      if (this.isGoalCelebration) {
        this.celebrationTimer -= dt;
        if (this.celebrationTimer <= 0) this.resetKickoff();
        return;
      }

      if (!this.ball.isInGoal) {
        if (this.ball.position.x > 52.5 && Math.abs(this.ball.position.z) < 3.66 && this.ball.position.y < 2.44) {
          this.onGoal(0, this.ball.lastOwner || this.controlledPlayer);
          return;
        } else if (this.ball.position.x < -52.5 && Math.abs(this.ball.position.z) < 3.66 && this.ball.position.y < 2.44) {
          this.onGoal(1, this.ball.lastOwner || this.teamB[6]);
          return;
        }
      }

      this.checkOutOfBounds();
      this.checkBallPossession();
      this.syncContextualUI();
      this.renderRadar();
    }

    checkOutOfBounds() {
      if (this.ball.isInGoal) return;

      const x = this.ball.position.x;
      const z = this.ball.position.z;
      const lastTeam = this.ball.lastTouchTeam !== null ? this.ball.lastTouchTeam : 0;
      const restartingTeam = 1 - lastTeam;

      if (Math.abs(z) > 34.4) {
        const clampedX = Math.max(-50, Math.min(50, x));
        const edgeZ = z > 0 ? 33.4 : -33.4;
        const teamArr = restartingTeam === 0 ? this.teamA : this.teamB;
        const taker = teamArr[2] && !teamArr[2].isExpelled ? teamArr[2] : teamArr.find(p => !p.isExpelled);
        this.setupSetPiece('🚩 LATERAL!', restartingTeam, taker, clampedX, edgeZ, false);
        return;
      }

      if (x > 52.8 || x < -52.8) {
        const isRightSide = x > 0;
        const defendingTeam = isRightSide ? 1 : 0;

        if (lastTeam === defendingTeam) {
          const attackingTeam = 1 - defendingTeam;
          const cornerX = isRightSide ? 51.8 : -51.8;
          const cornerZ = z >= 0 ? 33.2 : -33.2;
          const teamArr = attackingTeam === 0 ? this.teamA : this.teamB;
          const taker = teamArr.find(p => !p.isGoalkeeper && !p.isExpelled) || teamArr[0];
          this.setupSetPiece('🚩 ESCANTEIO!', attackingTeam, taker, cornerX, cornerZ, false);
        } else {
          const gk = defendingTeam === 0 ? this.teamA[0] : this.teamB[0];
          const gkX = isRightSide ? 48.0 : -48.0;
          this.setupSetPiece('🧤 TIRO DE META!', defendingTeam, gk, gkX, 0, false);
        }
      }
    }

    checkBallPossession() {
      if (this.isGoalCelebration || this.ball.currentOwner) return;

      const allPlayers = [...this.teamA, ...this.teamB];
      let closest = null;
      let minDist = 999;

      for (const p of allPlayers) {
        if (p.isExpelled) continue;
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
        } else if (closest.teamId === 1 && this.isTwoPlayer && this.controlledPlayerB !== closest) {
          this.selectControlledPlayerB(closest);
        }
      }
    }

    syncContextualUI() {
      if (typeof document === 'undefined') return;
      // No modo 2P Guest, o Player 2 controla o Time B (teamId = 1)
      const myTeamId = (typeof window !== 'undefined' && window.NetworkManager && window.NetworkManager.role === 'guest') ? 1 : 0;
      const mode = this.getMatchMode(myTeamId);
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

      if (scorer) {
        const dances = ['samba', 'siuuu', 'robot', 'griddy', 'airplane', 'heart'];
        scorer.performCelebration(scorer.danceStyle || dances[Math.floor(Math.random() * dances.length)]);
      }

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

      // Dispara fogos/confetes 3D coloridos no estádio + vibração no celular!
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([70, 40, 110]); } catch (err) {}
      }
      if (typeof window !== 'undefined' && window.Game && window.Game.stadium) {
        window.Game.stadium.triggerGoalFireworks(scoringTeam === 0 ? 50 : -50, 0);
      }

      if (typeof document !== 'undefined') {
        const goalBanner = document.getElementById('goal-banner');
        const scorerEl = document.getElementById('goal-scorer');
        if (goalBanner) {
          goalBanner.classList.add('show');
          if (scorerEl) {
            const scorerName = scorer ? scorer.name.toUpperCase() : 'CRAQUE';
            scorerEl.textContent = `💃 GOLAÇO DO ${scoringClub.name.toUpperCase()}! ${scorerName}! ⚽🎉`;
          }
        }
      }

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('long');
        window.AudioManager.playGoalCheer();
        const scorerName = scorer ? scorer.name : 'do camisa 10';
        window.AudioManager.narrate(`É gol! Goooool do ${scoringClub.name}! Dancinha comemorativa de ${scorerName}!`);
      }
    }

    endMatch() {
      // Se for mata-mata e empatou, chama Disputa de Pênaltis com o Cartão de Crédito do Juiz!
      if (this.isKnockout && this.scoreA === this.scoreB) {
        this.startPenaltyShootout();
        return;
      }
      this.finishMatch(null, null);
    }

    finishMatch(penA = null, penB = null) {
      this.isMatchOver = true;
      this.isPlaying = false;

      if (typeof window !== 'undefined' && window.AudioManager) {
        window.AudioManager.playWhistle('triple');
      }

      // Salva resultado e concede CARDS por vitórias e gols!
      let rewards = { p1CardsEarned: 0, p2CardsEarned: 0 };
      if (this.profileManager) {
        const home = this.teamsDb[this.homeTeamKey];
        const away = this.teamsDb[this.awayTeamKey];
        const finalA = penA !== null ? (penA > penB ? this.scoreA + 1 : this.scoreA) : this.scoreA;
        const finalB = penB !== null ? (penB > penA ? this.scoreB + 1 : this.scoreB) : this.scoreB;
        rewards = this.profileManager.recordMatchResult({
          homeName: this.profileManager.getProfile('p1').name,
          awayName: this.isTwoPlayer ? this.profileManager.getProfile('p2').name : 'IA',
          homeTeam: home ? home.name : this.homeTeamKey,
          awayTeam: away ? away.name : this.awayTeamKey,
          scoreA: finalA,
          scoreB: finalB,
          mode: this.isTwoPlayer ? '2P' : '1P'
        });
      }

      if (typeof document !== 'undefined') {
        const ftModal = document.getElementById('fulltime-modal');
        const ftScore = document.getElementById('fulltime-score');
        const ftCards = document.getElementById('fulltime-cards-earned');
        const homeData = this.teamsDb[this.homeTeamKey];
        const awayData = this.teamsDb[this.awayTeamKey];
        if (ftScore && homeData && awayData) {
          const penText = penA !== null ? ` (Pên: ${penA} x ${penB})` : '';
          ftScore.textContent = `${homeData.shortName} ${this.scoreA} x ${this.scoreB} ${awayData.shortName}${penText}`;
        }
        if (ftCards) {
          ftCards.textContent = `🃏 Você ganhou +${rewards.p1CardsEarned} CARDS para o Mercado!`;
        }
        if (ftModal) ftModal.style.display = 'flex';
      }

      if (typeof window !== 'undefined' && typeof window.onMatchFinishedCallback === 'function') {
        window.onMatchFinishedCallback({
          matchId: this.activeTournamentMatchId,
          scoreA: this.scoreA,
          scoreB: this.scoreB,
          penA,
          penB
        });
      }
    }

    resetKickoff() {
      this.isGoalCelebration = false;
      this.freeKickMode = false;
      this.freeKickState = null;
      this.hideFreeKickUI();
      this.pendingTackleApproach = null;
      this.ball.reset(0, 0);

      if (typeof document !== 'undefined') {
        const goalBanner = document.getElementById('goal-banner');
        if (goalBanner) goalBanner.classList.remove('show');
      }

      const resetArr = (arr) => {
        arr.forEach(p => {
          if (p.isExpelled) return;
          p.position.copy(p.homePos);
          p.velocity.set(0, 0, 0);
          p.stunTimer = 0;
          p.tackleCooldown = 0;
          p.isCelebrating = false;
          p.setShielding(false);
          p.setIntercepting(false);
        });
      };
      resetArr(this.teamA);
      resetArr(this.teamB);

      const kickoffPlayer = this.teamA.find(p => p.isStar && !p.isGoalkeeper && !p.isExpelled)
        || this.teamA.slice().reverse().find(p => !p.isGoalkeeper && !p.isExpelled)
        || this.teamA[0];
      this.selectControlledPlayer(kickoffPlayer);
      if (kickoffPlayer) {
        kickoffPlayer.position.set(-0.8, 0, 0);
        this.ball.position.set(0, this.ball.radius, 0);
        this.ball.setOwner(kickoffPlayer);
      }
      this.kickoffGraceTimer = 1.6;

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
      ctx.fillStyle = 'rgba(10, 22, 42, 0.84)';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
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
        if (p.isExpelled) return;
        ctx.beginPath();
        ctx.arc(toRadarX(p.position.x), toRadarY(p.position.z), p === this.controlledPlayer ? 4.0 : 2.7, 0, Math.PI * 2);
        ctx.fillStyle = p === this.controlledPlayer ? '#00ff88' : colorA;
        ctx.fill();
      });

      this.teamB.forEach(p => {
        if (p.isExpelled) return;
        ctx.beginPath();
        ctx.arc(toRadarX(p.position.x), toRadarY(p.position.z), p === this.controlledPlayerB ? 4.0 : 2.7, 0, Math.PI * 2);
        ctx.fillStyle = p === this.controlledPlayerB ? '#facc15' : colorB;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(toRadarX(this.ball.position.x), toRadarY(this.ball.position.z), 3.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }

  if (typeof window !== 'undefined') window.MatchManager = MatchManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = MatchManager;
})(typeof window !== 'undefined' ? window : globalThis);

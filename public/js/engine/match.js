// WORLD FOOTBALL 27 - PRIME Match Management Engine
// Suporte a troca dinâmica de clubes (Brasileirão e Champions League), placar com escudos e narração

class MatchManager {
  constructor(scene, ball) {
    this.scene = scene;
    this.ball = ball;

    this.scoreA = 0;
    this.scoreB = 0;
    this.matchTime = 0;
    this.half = 1;
    this.isPlaying = true;
    this.isGoalCelebration = false;
    this.celebrationTimer = 0;

    // Clubes ativos (Padrão: Flamengo vs Real Madrid)
    this.homeTeamKey = 'flamengo';
    this.awayTeamKey = 'realmadrid';

    this.teamA = [];
    this.teamB = [];
    this.controlledPlayer = null;

    this.initTeams();
    this.initRadar();
  }

  loadTeams(homeKey, awayKey) {
    this.homeTeamKey = homeKey;
    this.awayTeamKey = awayKey;

    // Destrói jogadores anteriores da cena 3D
    this.teamA.forEach(p => p.destroy());
    this.teamB.forEach(p => p.destroy());
    this.teamA = [];
    this.teamB = [];

    this.scoreA = 0;
    this.scoreB = 0;
    this.matchTime = 0;

    const scoreAEl = document.getElementById('score-a');
    const scoreBEl = document.getElementById('score-b');
    if (scoreAEl) scoreAEl.textContent = '0';
    if (scoreBEl) scoreBEl.textContent = '0';

    this.initTeams();

    // Narra o início do clássico
    const home = TEAMS_DATABASE[this.homeTeamKey];
    const away = TEAMS_DATABASE[this.awayTeamKey];
    if (window.AudioManager && home && away) {
      window.AudioManager.narrate(`Começa o jogão! ${home.name} contra ${away.name}! Haja coração, torcedor!`);
    }

    this.resetKickoff();
  }

  initTeams() {
    const homeData = TEAMS_DATABASE[this.homeTeamKey] || TEAMS_DATABASE.flamengo;
    const awayData = TEAMS_DATABASE[this.awayTeamKey] || TEAMS_DATABASE.realmadrid;

    // Atualiza nomes e bandeiras no HUD superior
    const nameA = document.getElementById('team-name-a');
    const nameB = document.getElementById('team-name-b');
    const flagA = document.getElementById('team-flag-a');
    const flagB = document.getElementById('team-flag-b');

    if (nameA) nameA.textContent = homeData.shortName;
    if (nameB) nameB.textContent = awayData.shortName;
    if (flagA) flagA.textContent = homeData.flag;
    if (flagB) flagB.textContent = awayData.flag;

    // Cria jogadores do Time da Casa (Time A)
    homeData.roster.forEach(p => {
      const pl = new Player(this.scene, {
        ...p,
        teamId: 0,
        teamData: homeData
      });
      this.teamA.push(pl);
    });

    // Cria jogadores do Time Visitante (Time B)
    awayData.roster.forEach(p => {
      const pl = new Player(this.scene, {
        ...p,
        teamId: 1,
        teamData: awayData
      });
      this.teamB.push(pl);
    });

    // Inicia controlando o craque da equipe da casa (ex: Arrascaeta / Pedro / Vini Jr.)
    const starIdx = homeData.roster.findIndex(r => r.isStar);
    this.selectControlledPlayer(this.teamA[starIdx !== -1 ? starIdx : 6]);
  }

  selectControlledPlayer(player) {
    if (this.controlledPlayer) {
      this.controlledPlayer.setControlled(false);
    }
    this.controlledPlayer = player;
    this.controlledPlayer.setControlled(true);

    const nameEl = document.getElementById('hud-player-name');
    const numEl = document.getElementById('hud-player-number');
    const posEl = document.getElementById('hud-player-pos');
    if (nameEl) nameEl.textContent = player.name.toUpperCase();
    if (numEl) numEl.textContent = '#' + player.number;
    if (posEl) posEl.textContent = player.role;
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
      this.selectControlledPlayer(closest);
    }
  }

  initRadar() {
    this.radarCanvas = document.getElementById('radar-canvas');
    if (this.radarCanvas) {
      this.radarCtx = this.radarCanvas.getContext('2d');
    }
  }

  update(dt) {
    if (!this.isPlaying) return;

    if (!this.isGoalCelebration) {
      this.matchTime += dt * 18;
      const totalMinutes = Math.min(90, Math.floor(this.matchTime / 60));
      const clockEl = document.getElementById('match-clock');
      if (clockEl) {
        const mins = String(totalMinutes).padStart(2, '0');
        clockEl.textContent = `${mins}:00`;
      }
    }

    if (this.controlledPlayer) {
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

    // Detecção de Gol
    if (!this.ball.isInGoal) {
      if (this.ball.position.x > 52.5 && Math.abs(this.ball.position.z) < 3.66 && this.ball.position.y < 2.44) {
        // GOL DO TIME A!
        this.onGoal(0, this.ball.lastOwner || this.controlledPlayer);
      } else if (this.ball.position.x < -52.5 && Math.abs(this.ball.position.z) < 3.66 && this.ball.position.y < 2.44) {
        // GOL DO TIME B!
        this.onGoal(1, this.ball.lastOwner || this.teamB[6]);
      }
    }

    this.checkBallPossession();
    this.renderRadar();
  }

  checkBallPossession() {
    if (this.isGoalCelebration) return;

    const allPlayers = [...this.teamA, ...this.teamB];
    let closest = null;
    let minDist = 999;

    for (const p of allPlayers) {
      const d = p.position.distanceTo(this.ball.position);
      if (d < minDist) {
        minDist = d;
        closest = p;
      }
    }

    if (minDist < 1.1 && this.ball.position.y < 1.4 && !closest.isTackling) {
      if (this.ball.currentOwner !== closest) {
        this.ball.currentOwner = closest;
        this.ball.lastOwner = closest;
        if (closest.teamId === 0 && this.controlledPlayer !== closest) {
          this.selectControlledPlayer(closest);
        }
      }
    }
  }

  onGoal(scoringTeam, scorer) {
    this.ball.isInGoal = true;
    this.isGoalCelebration = true;
    this.celebrationTimer = 4.5;

    const homeData = TEAMS_DATABASE[this.homeTeamKey];
    const awayData = TEAMS_DATABASE[this.awayTeamKey];
    const scoringClub = scoringTeam === 0 ? homeData : awayData;

    if (scoringTeam === 0) {
      this.scoreA++;
      const el = document.getElementById('score-a');
      if (el) el.textContent = this.scoreA;
    } else {
      this.scoreB++;
      const el = document.getElementById('score-b');
      if (el) el.textContent = this.scoreB;
    }

    const goalBanner = document.getElementById('goal-banner');
    const scorerEl = document.getElementById('goal-scorer');
    if (goalBanner) {
      goalBanner.classList.add('show');
      if (scorerEl) {
        const scorerName = scorer ? scorer.name.toUpperCase() : 'CRAQUE';
        scorerEl.textContent = `GOL DO ${scoringClub.name.toUpperCase()}! ${scorerName}! ⚽🔥`;
      }
    }

    if (window.AudioManager) {
      window.AudioManager.playWhistle('long');
      window.AudioManager.playGoalCheer();
      // Narração em tempo real!
      const scorerName = scorer ? scorer.name : 'do camisa 10';
      window.AudioManager.narrate(`É gol! Goooool do ${scoringClub.name}! Golaço espetacular de ${scorerName}! Que pintura!`);
    }
  }

  resetKickoff() {
    this.isGoalCelebration = false;
    this.ball.reset(0, 0);

    const goalBanner = document.getElementById('goal-banner');
    if (goalBanner) goalBanner.classList.remove('show');

    this.teamA.forEach(p => {
      p.position.copy(p.homePos);
      p.velocity.set(0, 0, 0);
    });

    this.teamB.forEach(p => {
      p.position.copy(p.homePos);
      p.velocity.set(0, 0, 0);
    });

    this.selectControlledPlayer(this.teamA[5]);
    this.teamA[5].position.set(-1.0, 0, 0);

    if (window.AudioManager) {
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

    const homeData = TEAMS_DATABASE[this.homeTeamKey];
    const awayData = TEAMS_DATABASE[this.awayTeamKey];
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

window.MatchManager = MatchManager;

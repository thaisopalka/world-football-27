// WORLD FOOTBALL 27 - Tactical Match AI Engine
// Inteligência artificial tática: posicionamento por função, marcação, passes, corridas no espaço e defesas

class MatchAI {
  constructor(match) {
    this.match = match;
  }

  update(dt, teamA, teamB, ball, controlledPlayer) {
    const possessingTeam = ball.currentOwner ? ball.currentOwner.teamId : null;

    // Atualiza jogadores do Time A (Brasil / Usuário)
    teamA.forEach(p => {
      if (p === controlledPlayer) return; // Jogador controlado pelo usuário
      this.updatePlayerAI(p, dt, teamA, teamB, ball, possessingTeam === 0);
    });

    // Atualiza jogadores do Time B (Adversário CPU)
    teamB.forEach(p => {
      this.updatePlayerAI(p, dt, teamB, teamA, ball, possessingTeam === 1);
    });
  }

  updatePlayerAI(player, dt, myTeam, opponentTeam, ball, teamHasBall) {
    // 1. Lógica do Goleiro (GK)
    if (player.isGoalkeeper) {
      this.updateGoalkeeper(player, dt, ball);
      return;
    }

    const distToBall = player.position.distanceTo(ball.position);
    const attackDir = player.teamId === 0 ? 1 : -1;
    const opponentGoalX = attackDir * 52.5;

    // Se o jogador estiver conduzindo a bola
    if (ball.currentOwner === player) {
      this.handleBallCarrier(player, dt, myTeam, opponentTeam, ball, opponentGoalX, attackDir);
      return;
    }

    // Se o time estiver com a bola (Fase Ofensiva)
    if (teamHasBall) {
      // Avança e procura espaços livres para receber passe
      let targetX = player.homePos.x + attackDir * 14;
      let targetZ = player.homePos.z;

      if (player.role === 'ATT') {
        // Atacantes infiltram na grande área adversária
        targetX = Math.max(-46, Math.min(46, opponentGoalX - attackDir * 8));
        targetZ = player.homePos.z * 0.7;
      } else if (player.role === 'MID') {
        // Meias acompanham a jogada para dar opção de passe
        targetX = ball.position.x - attackDir * 4;
        targetZ = player.homePos.z + (ball.position.z > 0 ? 3 : -3);
      }

      this.moveTowards(player, targetX, targetZ, 4.8);
      return;
    }

    // Se o time NÃO estiver com a bola (Fase Defensiva)
    // Encontra o jogador mais próximo da bola para dar o bote / pressionar
    let closestToBall = myTeam[1];
    let minDist = 999;
    for (let i = 1; i < myTeam.length; i++) {
      const d = myTeam[i].position.distanceTo(ball.position);
      if (d < minDist) {
        minDist = d;
        closestToBall = myTeam[i];
      }
    }

    if (player === closestToBall && distToBall < 26) {
      // Pressiona o portador da bola
      this.moveTowards(player, ball.position.x, ball.position.z, 7.5, true);

      // Se estiver na distância de bote, aplica carrinho / desarme
      if (distToBall < 1.3 && ball.currentOwner && ball.currentOwner.teamId !== player.teamId) {
        player.performTackle();
        if (Math.random() < 0.7) {
          // Desarme com sucesso!
          ball.currentOwner = player;
          ball.lastOwner = player;
          if (window.AudioManager) window.AudioManager.playTackle();
        }
      }
    } else {
      // Retorna para a posição tática defensiva protegendo o próprio gol
      const defX = player.homePos.x * 0.9;
      const defZ = player.homePos.z;
      this.moveTowards(player, defX, defZ, 4.5);
    }
  }

  handleBallCarrier(player, dt, myTeam, opponentTeam, ball, opponentGoalX, attackDir) {
    const distToGoal = Math.abs(opponentGoalX - player.position.x);

    // 1. Verifica se está em boa posição de chute ao gol (< 24m)
    if (distToGoal < 24 && Math.abs(player.position.z) < 14) {
      player.performShoot();
      const goalTarget = new THREE.Vector3(opponentGoalX, 1.2, (Math.random() - 0.5) * 4.5);
      const shootDir = goalTarget.sub(player.position).normalize();
      const power = 0.8 + Math.random() * 0.2;
      ball.kick(shootDir, power, 0.22, (Math.random() - 0.5) * 0.8);
      return;
    }

    // 2. Verifica se há um companheiro melhor posicionado à frente para passar
    let bestPassCandidate = null;
    let bestScore = -999;

    for (let i = 1; i < myTeam.length; i++) {
      const teammate = myTeam[i];
      if (teammate === player) continue;

      const fwdProgress = (teammate.position.x - player.position.x) * attackDir;
      const passDist = player.position.distanceTo(teammate.position);

      if (fwdProgress > 2 && passDist > 6 && passDist < 28) {
        const score = fwdProgress * 2 - (Math.abs(teammate.position.z) * 0.5);
        if (score > bestScore) {
          bestScore = score;
          bestPassCandidate = teammate;
        }
      }
    }

    // Se estiver sendo pressionado, toca a bola
    let underPressure = false;
    for (const opp of opponentTeam) {
      if (player.position.distanceTo(opp.position) < 3.2) {
        underPressure = true;
        break;
      }
    }

    if (underPressure && bestPassCandidate && Math.random() < 0.65) {
      ball.pass(bestPassCandidate.position, 1.1);
      return;
    }

    // 3. Caso contrário, conduz a bola em velocidade em direção ao gol adversário
    const targetX = player.position.x + attackDir * 15;
    const targetZ = player.position.z * 0.8;
    this.moveTowards(player, targetX, targetZ, 6.2, true);
  }

  updateGoalkeeper(gk, dt, ball) {
    const goalX = gk.teamId === 0 ? -52.0 : 52.0;
    const facing = gk.teamId === 0 ? 1 : -1;

    // Acompanha a coordenada Z da bola na linha do gol
    const targetZ = Math.max(-3.0, Math.min(3.0, ball.position.z * 0.7));
    gk.position.z += (targetZ - gk.position.z) * Math.min(1.0, dt * 6);
    gk.position.x = goalX + facing * 0.8;
    gk.heading = gk.teamId === 0 ? 0 : Math.PI;

    // Se a bola for chutada em direção ao gol, o goleiro se estica / espalma!
    const ballHeadingToMe = (ball.velocity.x * facing) < -3;
    const ballDist = gk.position.distanceTo(ball.position);

    if (ballHeadingToMe && ballDist < 5.0 && !gk.isDiving) {
      const diveSide = ball.position.z > gk.position.z ? 1 : -1;
      gk.dive(diveSide);

      // Chance de espalmar a bola
      if (ballDist < 2.2) {
        ball.velocity.x = facing * (8 + Math.random() * 5);
        ball.velocity.z += (Math.random() - 0.5) * 12;
        ball.velocity.y = 3 + Math.random() * 3;
        if (window.AudioManager) window.AudioManager.playPostHit();
      }
    }
  }

  moveTowards(player, targetX, targetZ, speed, sprint = false) {
    const dx = targetX - player.position.x;
    const dz = targetZ - player.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.4) {
      player.velocity.x = (dx / dist) * speed;
      player.velocity.z = (dz / dist) * speed;
      player.isSprinting = sprint;
    } else {
      player.velocity.x = 0;
      player.velocity.z = 0;
      player.isSprinting = false;
    }
  }
}

window.MatchAI = MatchAI;

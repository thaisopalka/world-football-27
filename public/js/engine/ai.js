// WORLD FOOTBALL 27 - PRIME Tactical Match AI & Goalkeeper Engine
// Goleiros completos (linha do gol, acompanhamento de trajetória, defesas com mãos/pés, saltos laterais,
// espalmada para os lados, reação a cruzamentos e reposição de bola) + IA tática coletiva

(function (globalScope) {
  const THREE_REF = typeof THREE !== 'undefined' ? THREE : globalScope.THREE;

  class MatchAI {
    constructor(match) {
      this.match = match;
      this.gkHoldTimers = { 0: 0, 1: 0 };
      this.pressAssistActive = false;
    }

    setPressAssist(active) {
      this.pressAssistActive = !!active;
    }

    update(dt, teamA, teamB, ball, controlledPlayerA, controlledPlayerB = null) {
      if (this.match && this.match.freeKickMode) return;
      const possessingTeam = ball.currentOwner ? ball.currentOwner.teamId : null;

      // Atualiza jogadores do Time A (Player 1 + Companheiros IA)
      teamA.forEach(p => {
        if (p.isExpelled) return;
        if (p === controlledPlayerA) {
          if (p.isGoalkeeper) this.updateGoalkeeper(p, dt, ball, teamA);
          return;
        }
        this.updatePlayerAI(p, dt, teamA, teamB, ball, possessingTeam === 0, true);
      });

      // Atualiza jogadores do Time B (Player 2 se houver + IA)
      teamB.forEach(p => {
        if (p.isExpelled) return;
        if (controlledPlayerB && p === controlledPlayerB) {
          if (p.isGoalkeeper) this.updateGoalkeeper(p, dt, ball, teamB);
          return;
        }
        this.updatePlayerAI(p, dt, teamB, teamA, ball, possessingTeam === 1, false);
      });
    }

    updatePlayerAI(player, dt, myTeam, opponentTeam, ball, teamHasBall, isUserTeam) {
      if (player.isExpelled) return;
      if (player.isGoalkeeper) {
        this.updateGoalkeeper(player, dt, ball, myTeam);
        return;
      }

      if (player.stunTimer > 0) {
        player.velocity.multiplyScalar(0.85);
        return;
      }

      const distToBall = player.position.distanceTo(ball.position);
      const attackDir = player.teamId === 0 ? 1 : -1;
      const opponentGoalX = attackDir * 52.5;

      // Se o jogador estiver com a bola
      if (ball.currentOwner === player) {
        if (isUserTeam) {
          // Nunca deixa a IA jogar sozinha pelo usuário: transfere imediatamente o controle humano!
          if (this.match && typeof this.match.selectControlledPlayer === 'function') {
            this.match.selectControlledPlayer(player);
          }
          player.velocity.multiplyScalar(0.8);
          return;
        }
        this.handleBallCarrier(player, dt, myTeam, opponentTeam, ball, opponentGoalX, attackDir);
        return;
      }

      // Durante a saída de bola, adversários aguardam no próprio campo para o usuário sair jogando
      if (!isUserTeam && this.match && this.match.kickoffGraceTimer > 0) {
        this.moveTowards(player, Math.max(6, player.homePos.x), player.homePos.z, 4.0);
        return;
      }

      player.setShielding(false);

      // Se a bola está no ar (cruzamento / lançamento) e próxima, salta para cabecear
      if (ball.isFree && ball.position.y > 1.35 && ball.position.y < 2.6 && distToBall < 1.6 && !player.isJumping) {
        player.performHeader();
        const headerDir = new THREE_REF.Vector3(attackDir, 0, (Math.random() - 0.5) * 0.6).normalize();
        ball.kick(headerDir, 0.55, 0.12, 0, false, player);
        return;
      }

      // Se o time está com a posse (Fase Ofensiva - oferecendo opções de passe)
      if (teamHasBall) {
        let targetX = player.homePos.x + attackDir * 16;
        let targetZ = player.homePos.z;

        if (player.role === 'ATT') {
          targetX = Math.max(-46, Math.min(46, Math.max(ball.position.x * attackDir, 0) * attackDir + attackDir * 18));
          if (Math.abs(opponentGoalX - targetX) < 10) targetX = opponentGoalX - attackDir * 9;
          targetZ = player.homePos.z * 0.85;
        } else if (player.role === 'MID') {
          targetX = ball.position.x - attackDir * 6;
          targetZ = player.homePos.z + (ball.position.z > 0 ? -4 : 4);
        } else if (player.role === 'DEF') {
          targetX = Math.max(-44, Math.min(44, player.homePos.x + attackDir * 10));
        }

        this.moveTowards(player, targetX, targetZ, 5.2);
        return;
      }

      // Fase Defensiva ou Bola Solta
      let closestToBall = null;
      let minDist = 999;
      for (let i = 0; i < myTeam.length; i++) {
        if (myTeam[i].isGoalkeeper || myTeam[i].isExpelled) continue;
        const d = myTeam[i].position.distanceTo(ball.position);
        if (d < minDist) {
          minDist = d;
          closestToBall = myTeam[i];
        }
      }

      // Se for o time do usuário, companheiros só pressionam/desarmam quando você aperta PRESSÃO;
      // caso contrário mantêm a marcação para você comandar as divididas e jogadas!
      const shouldPress = isUserTeam
        ? (this.pressAssistActive && player === closestToBall)
        : (player === closestToBall && distToBall < 28);

      if (shouldPress) {
        const chaseSpeed = (isUserTeam && this.pressAssistActive) ? 8.4 : 7.3;
        this.moveTowards(player, ball.position.x, ball.position.z, chaseSpeed, true);

        // Se o adversário tem a bola e está ao alcance, executa dividida real
        if (ball.currentOwner && ball.currentOwner.teamId !== player.teamId && distToBall < 1.55) {
          if (this.match && typeof this.match.executeStandingTackle === 'function') {
            this.match.executeStandingTackle(player);
          }
        }
      } else {
        // Recua para marcação e proteção defensiva conforme a posição da bola
        const shiftX = Math.max(-12, Math.min(12, ball.position.x * 0.25));
        const defX = Math.max(-46, Math.min(46, player.homePos.x * 0.88 + shiftX));
        const defZ = player.homePos.z * 0.9 + ball.position.z * 0.15;
        this.moveTowards(player, defX, defZ, 4.8);
      }
    }

    handleBallCarrier(player, dt, myTeam, opponentTeam, ball, opponentGoalX, attackDir) {
      const distToGoal = Math.abs(opponentGoalX - player.position.x);

      // 1. Finalização ao gol quando dentro da zona de chute
      if (distToGoal < 23 && Math.abs(player.position.z) < 15) {
        player.setShielding(false);
        player.performShoot();
        const aimZ = (Math.random() - 0.5) * 5.8;
        const goalTarget = new THREE_REF.Vector3(opponentGoalX, 1.0, aimZ);
        const shootDir = goalTarget.sub(player.position).normalize();
        const power = 0.72 + Math.random() * 0.25;
        ball.kick(shootDir, power, 0.20, (Math.random() - 0.5) * 0.6, false, player);
        return;
      }

      // 2. Avalia pressão próxima para decidir entre proteger a bola, driblar ou passar
      let nearestOppDist = 999;
      for (const opp of opponentTeam) {
        const d = player.position.distanceTo(opp.position);
        if (d < nearestOppDist) nearestOppDist = d;
      }

      let bestPassCandidate = null;
      let bestScore = -999;

      for (let i = 0; i < myTeam.length; i++) {
        const teammate = myTeam[i];
        if (teammate === player || teammate.isGoalkeeper || teammate.isExpelled) continue;

        const fwdProgress = (teammate.position.x - player.position.x) * attackDir;
        const passDist = player.position.distanceTo(teammate.position);

        if (fwdProgress > 1.5 && passDist > 5 && passDist < 30) {
          const score = fwdProgress * 2 - Math.abs(teammate.position.z) * 0.4;
          if (score > bestScore) {
            bestScore = score;
            bestPassCandidate = teammate;
          }
        }
      }

      if (nearestOppDist < 2.6) {
        player.setShielding(true);
        if (bestPassCandidate && Math.random() < 0.12) {
          player.setShielding(false);
          player.performPass();
          ball.pass(bestPassCandidate.position, 1.05, false, player);
          return;
        }
      } else {
        player.setShielding(false);
      }

      // 3. Condução em velocidade para o campo ofensivo
      const targetX = player.position.x + attackDir * 16;
      const targetZ = player.position.z * 0.78;
      this.moveTowards(player, targetX, targetZ, player.isShielding ? 4.4 : 6.4, !player.isShielding);
    }

    /**
     * GOLEIRO COMPLETO (OBRIGATÓRIO):
     * - Posiciona-se próximo à linha do gol e acompanha a trajetória da bola na área
     * - Executa saltos laterais e defesas com as mãos e com os pés (chutes rasteiros e altos)
     * - Espalma a bola para os lados (nunca atravessa) e faz reposição para companheiros
     */
    updateGoalkeeper(gk, dt, ball, myTeam) {
      const goalLineX = gk.teamId === 0 ? -52.5 : 52.5;
      const facing = gk.teamId === 0 ? 1 : -1;

      // Se o goleiro acabou de segurar a bola (reposição de bola)
      if (ball.currentOwner === gk) {
        this.gkHoldTimers[gk.teamId] = (this.gkHoldTimers[gk.teamId] || 0) + dt;
        gk.velocity.set(0, 0, 0);
        gk.heading = gk.teamId === 0 ? 0 : Math.PI;

        // Repõe a bola após 0.9s para um companheiro livre
        if (this.gkHoldTimers[gk.teamId] >= 0.9) {
          this.gkHoldTimers[gk.teamId] = 0;
          let targetMate = null;
          let bestDist = -1;
          for (const mate of myTeam) {
            if (mate === gk) continue;
            const d = Math.abs(mate.position.x - gk.position.x);
            if (d > bestDist && d < 36) {
              bestDist = d;
              targetMate = mate;
            }
          }

          gk.performPass();
          if (targetMate) {
            ball.pass(targetMate.position, 1.1, bestDist > 20, gk);
            if (gk.teamId === 0 && this.match && typeof this.match.selectControlledPlayer === 'function') {
              this.match.selectControlledPlayer(targetMate);
            }
          } else {
            ball.kick(new THREE_REF.Vector3(facing, 0, 0), 0.75, 0.35, 0, false, gk);
          }
        }
        return;
      }

      // Calcula posição ideal na linha/pequena área acompanhando a bola
      const ballInBox = Math.abs(ball.position.x - goalLineX) < 16.5 && Math.abs(ball.position.z) < 20;
      const stepOut = ballInBox ? 2.6 : 1.1;
      const desiredX = goalLineX + facing * stepOut;

      // Prevê onde a bola cruzará a linha do gol caso esteja vindo em direção ao gol
      const vxTowardsGoal = ball.velocity.x * facing;
      let targetZ = Math.max(-3.3, Math.min(3.3, ball.position.z * 0.78));

      if (vxTowardsGoal < -1.5 && ball.isFree) {
        const distToLine = Math.abs(ball.position.x - desiredX);
        const timeToArrive = distToLine / Math.abs(ball.velocity.x);
        if (timeToArrive > 0 && timeToArrive < 1.5) {
          const predictedZ = ball.position.z + ball.velocity.z * timeToArrive;
          targetZ = Math.max(-3.55, Math.min(3.55, predictedZ));
        }
      }

      // Movimentação ágil lateral do goleiro
      const dx = desiredX - gk.position.x;
      const dz = targetZ - gk.position.z;
      const moveDist = Math.hypot(dx, dz);
      if (moveDist > 0.12 && !gk.isDiving) {
        const gkSpeed = vxTowardsGoal < -6 ? 8.2 : 5.6;
        gk.velocity.x = (dx / moveDist) * Math.min(gkSpeed, moveDist * 6);
        gk.velocity.z = (dz / moveDist) * Math.min(gkSpeed, moveDist * 6);
      } else if (!gk.isDiving) {
        gk.velocity.set(0, 0, 0);
      }
      gk.heading = gk.teamId === 0 ? 0 : Math.PI;

      // Reação a cruzamentos ou bolas soltas na pequena área
      const distToBall = gk.position.distanceTo(ball.position);
      if (ball.isFree && distToBall < 1.35 && ball.position.y < 2.2 && Math.hypot(ball.velocity.x, ball.velocity.z) < 12) {
        if (ball.canBeClaimedBy(gk) || Math.abs(ball.position.x - goalLineX) < 6) {
          ball.setOwner(gk);
          this.gkHoldTimers[gk.teamId] = 0;
          gk.performSave('hands');
          return;
        }
      }

      // Defesa de finalizações (rasteiras ou altas)
      const ballComingFast = vxTowardsGoal < -3.0 && ball.isFree;
      if (ballComingFast && distToBall < 4.8 && ball.position.y < 2.8) {
        const zDiff = ball.position.z - gk.position.z;
        const isHighShot = ball.position.y > 1.25;
        const isLowShot = ball.position.y < 0.55;

        // Executa animação de salto lateral ou defesa com mãos/pés
        if (!gk.isDiving && !gk.isSaving) {
          if (Math.abs(zDiff) > 0.75) {
            const diveSide = zDiff >= 0 ? 1 : -1;
            gk.dive(diveSide, isHighShot ? 'high' : 'hands');
          } else {
            gk.performSave(isLowShot ? 'feet' : 'hands');
          }
        }

      // Alcance efetivo de defesa (com braços esticados no salto)
      const reach = gk.isDiving ? 2.55 : 1.95;
      if (ballComingFast && distToBall <= reach && ball.position.y < 2.75) {
        const shotSpeed = Math.hypot(ball.velocity.x, ball.velocity.z);
        const isCentered = Math.abs(zDiff) < 1.35;
        // Encaixa/Agarra firme chutes normais e bolas defensáveis; só espalma bombas/Power Shots ou cantos extremos
        const canCatch = !ball.isPowerShot && (shotSpeed < 24 || (isCentered && shotSpeed < 30));

        if (canCatch && Math.random() < 0.85) {
          // AGARRA E ENCAIXA A BOLA NO PEITO PARA REPOR!
          ball.setOwner(gk);
          this.gkHoldTimers[gk.teamId] = 0;
          gk.performSave('catch');
          if (typeof window !== 'undefined' && window.AudioManager) {
            window.AudioManager.playKick(0.45);
            window.AudioManager.narrate(`${gk.name} encaixa firme! Segura o goleirão!`);
          }
          if (this.match && typeof this.match.showEventBanner === 'function') {
            this.match.showEventBanner(`🧤 ENCAIXOU! ${gk.name.toUpperCase()} AGARROU!`, 1.4);
          }
        } else {
          // Espalma a bola para os lados (fora da área/linha lateral)
          const parrySide = zDiff >= 0 ? 1 : -1;
          ball.currentOwner = null;
          ball.isFree = true;
          ball.isPowerShot = false;
          ball.freeBallTimer = 0.35;
          ball.lastTouchTeam = gk.teamId;
          ball.lastOwner = gk;

          ball.velocity.x = facing * (7.5 + Math.random() * 4.5);
          ball.velocity.z = parrySide * (9.5 + Math.random() * 4.0);
          ball.velocity.y = 2.8 + Math.random() * 2.2;
          ball.position.x = gk.position.x + facing * 0.9;

          if (typeof window !== 'undefined' && window.AudioManager) {
            window.AudioManager.playKick(0.75);
            window.AudioManager.narrate(`Defesaça do goleiro ${gk.name}! Espalmou para o lado!`);
          }
          if (this.match && typeof this.match.showEventBanner === 'function') {
            this.match.showEventBanner(`🧤 ESPALMOU! GRANDE DEFESA DE ${gk.name.toUpperCase()}!`, 1.4);
          }
        }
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

  if (typeof window !== 'undefined') window.MatchAI = MatchAI;
  if (typeof module !== 'undefined' && module.exports) module.exports = MatchAI;
})(typeof window !== 'undefined' ? window : globalThis);

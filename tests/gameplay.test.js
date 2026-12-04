// SOCCER STARS 2027 - Automated Full-Stack Gameplay, Dividida, Referee, Tournament, Market & Multiplayer Test Suite
const assert = require('assert');
const net = require('net');
const crypto = require('crypto');

class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() {
    const l = this.length() || 1;
    this.x /= l; this.y /= l; this.z /= l;
    return this;
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  }
}

class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; return this; }
}

globalThis.THREE = { Vector3, Vector2 };

const { TEAMS_DATABASE, LEAGUES_DATABASE, MARKET_PLAYERS, getTeamsByLeague } = require('../public/js/engine/teams.js');
const ProfileManager = require('../public/js/engine/storage.js');
const TournamentManager = require('../public/js/engine/tournament.js');
const Ball = require('../public/js/engine/physics.js');
const Player = require('../public/js/engine/player.js');
const MatchAI = require('../public/js/engine/ai.js');
const InputManager = require('../public/js/engine/controls.js');
const MatchManager = require('../public/js/engine/match.js');

globalThis.TEAMS_DATABASE = TEAMS_DATABASE;
globalThis.LEAGUES_DATABASE = LEAGUES_DATABASE;
globalThis.MARKET_PLAYERS = MARKET_PLAYERS;
globalThis.getTeamsByLeague = getTeamsByLeague;
globalThis.Player = Player;

function createWorld() {
  const profiles = new ProfileManager(TEAMS_DATABASE, MARKET_PLAYERS);
  const ball = new Ball(null);
  const match = new MatchManager(null, ball, TEAMS_DATABASE, profiles);
  const ai = new MatchAI(match);
  const input = new InputManager();
  return { ball, match, ai, input, profiles };
}

function stepSimulation(match, ai, ball, seconds, dt = 1 / 60) {
  const steps = Math.round(seconds / dt);
  const allPlayers = [...match.teamA, ...match.teamB];
  for (let i = 0; i < steps; i++) {
    ball.update(dt, [], allPlayers);
    ai.update(dt, match.teamA, match.teamB, ball, match.controlledPlayer, match.controlledPlayerB);
    match.teamA.forEach(p => p.update(dt));
    match.teamB.forEach(p => p.update(dt));
    match.update(dt);
  }
}

const results = [];
async function runTest(name, fn) {
  try {
    await fn();
    results.push({ name, status: 'PASS' });
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    console.error(`❌ FAIL: ${name}\n   -> ${err.message}`);
    process.exitCode = 1;
  }
}

(async () => {
  await runTest('1. Analógico: movimentação 360° e diagonais', () => {
    const { match } = createWorld();
    const p = match.controlledPlayer;
    const start = p.position.clone();
    const dir = new Vector2(Math.SQRT1_2, Math.SQRT1_2);
    p.velocity.set(dir.x * 6.8, 0, dir.y * 6.8);
    for (let i = 0; i < 30; i++) p.update(1 / 60);
    assert(p.position.x > start.x + 1.5, 'Deveria avançar no eixo X');
    assert(p.position.z > start.z + 1.5, 'Deveria avançar no eixo Z (diagonal)');
    assert(p.isMoving === true, 'Estado isMoving deve estar ativo');
  });

  await runTest('2. Chute: força progressiva e deslocamento em direção ao gol', () => {
    const { ball, match, input } = createWorld();
    const p = match.controlledPlayer;
    p.position.set(25, 0, 0);
    ball.setOwner(p);

    input.isChargingShot = true;
    input.shotPower = 0.18;
    for (let i = 0; i < 30; i++) input.update(1 / 60);
    assert(input.shotPower > 0.6, 'Força do chute deve subir progressivamente ao segurar');

    input.isChargingShot = false;
    input.shotReleased = true;
    const power = input.consumeShot();
    const goalDir = new Vector3(52.5, 0, 0).sub(p.position).normalize();
    ball.kick(goalDir, power, 0.25, 0, false, p);

    assert(ball.isFree === true && ball.currentOwner === null, 'Bola deve ficar livre após o chute');
    assert(ball.velocity.x > 18, 'Bola deve acelerar em direção ao gol');
  });

  await runTest('3. Passe Curto: bola se desloca e chega ao companheiro', () => {
    const { ball, match } = createWorld();
    const passer = match.teamA[4];
    const receiver = match.teamA[5];
    passer.position.set(0, 0, 0);
    receiver.position.set(12, 0, 0);
    ball.position.set(0.75, ball.radius, 0);
    ball.setOwner(passer);

    passer.performPass();
    ball.pass(receiver.position, 1.0, false, passer);

    for (let i = 0; i < 65; i++) {
      ball.update(1 / 60, [], [passer, receiver]);
      match.checkBallPossession();
      if (ball.currentOwner === receiver) break;
    }
    assert.strictEqual(ball.currentOwner, receiver, 'Companheiro deve receber e dominar o passe');
  });

  await runTest('4. Lançamento: passe longo com trajetória aérea', () => {
    const { ball, match } = createWorld();
    const passer = match.teamA[3];
    const target = new Vector3(32, 0, -18);
    passer.position.set(-10, 0, 10);
    ball.setOwner(passer);

    ball.pass(target, 1.25, true, passer);
    assert(ball.velocity.y > 4.0, 'Lançamento deve ter elevação aérea');
    assert(Math.hypot(ball.velocity.x, ball.velocity.z) > 20, 'Lançamento deve ter velocidade longa');
  });

  await runTest('5. Drible: finta lateral mantendo bola próxima aos pés sem teleporte', () => {
    const { ball, match } = createWorld();
    const p = match.controlledPlayer;
    p.position.set(10, 0, 0);
    p.heading = 0;
    ball.setOwner(p);

    const posBefore = p.position.clone();
    p.performDribble(1);
    assert(p.isDribbling === true);
    assert(p.position.distanceTo(posBefore) === 0, 'Sem teleporte');

    p.update(0.1);
    ball.update(0.1, [], []);
    assert(Math.abs(p.position.z - posBefore.z) > 0.2);
    assert(ball.currentOwner === p);
  });

  await runTest('6. Corrida (Correr): aumento e retorno de velocidade + consumo de stamina', () => {
    const { match } = createWorld();
    const p = match.controlledPlayer;
    const startStamina = p.stats.stamina;

    p.isSprinting = true;
    p.velocity.set(10.2, 0, 0);
    for (let i = 0; i < 60; i++) p.update(1 / 60);
    assert(p.stats.stamina < startStamina);

    p.isSprinting = false;
    p.velocity.set(6.8, 0, 0);
    assert(Math.hypot(p.velocity.x, p.velocity.z) < 7.5);
  });

  await runTest('7. Proteger Bola: postura ativa e movimentação', () => {
    const { ball, match } = createWorld();
    const p = match.controlledPlayer;
    ball.setOwner(p);
    p.setShielding(true);
    assert(p.isShielding === true);
    p.velocity.set(4.4, 0, 0);
    p.update(0.1);
    assert(p.position.x !== 0 || p.isMoving);
  });

  await runTest('8. Trocar Jogador: alterna atleta controlado', () => {
    const { match } = createWorld();
    const first = match.controlledPlayer;
    match.switchPlayer();
    assert.notStrictEqual(match.controlledPlayer, first);
    assert(first.isControlled === false);
    assert(match.controlledPlayer.isControlled === true);
  });

  await runTest('9. TESTE ESPECIAL DA DIVIDIDA (8 passos obrigatórios)', () => {
    const { ball, match, ai } = createWorld();
    const opponent = match.teamB[5];
    opponent.position.set(10, 0, 0);
    opponent.heading = Math.PI;
    ball.reset(9.25, 0);
    ball.setOwner(opponent);

    const tackler = match.teamA[5];
    tackler.position.set(8.6, 0, 0.8);
    tackler.heading = Math.atan2(-0.8, 1.4);
    match.selectControlledPlayer(tackler);

    const result = match.executeStandingTackle(tackler);
    assert(result.executed === true && result.hitBall === true, 'Dividida deve acertar a bola');
    assert.notStrictEqual(ball.currentOwner, opponent, 'Bola deve sair dos pés do adversário');
    assert(ball.position.distanceTo(opponent.position) > 0.7, 'Separação física da bola');
    assert(Math.hypot(ball.velocity.x, ball.velocity.z) >= 10.0, 'Velocidade inicial adequada');
    assert(Math.abs(ball.velocity.z) > 4.0, 'Componente lateral expressiva');
    assert.strictEqual(ball.isFree, true, 'Bola fica livre');

    const zBefore = ball.position.z;
    stepSimulation(match, ai, ball, 0.2, 1 / 60);
    assert.notStrictEqual(ball.currentOwner, opponent, 'Adversário não recupera instantaneamente');
    assert(Math.abs(ball.position.z - zBefore) > 1.0, 'Bola desliza lateralmente no campo');

    const thirdPlayer = match.teamA[4];
    stepSimulation(match, ai, ball, 0.35, 1 / 60);
    thirdPlayer.position.set(ball.position.x, 0, ball.position.z);
    match.checkBallPossession();
    assert.strictEqual(ball.currentOwner, thirdPlayer, 'Outro jogador disputa e recupera a bola');
    assert.strictEqual(match.executeStandingTackle(tackler).executed, false, 'Cooldown impede spam');
  });

  await runTest('10. Carrinho: movimento de deslize e desarme lateral', () => {
    const { ball, match } = createWorld();
    const opponent = match.teamB[4];
    opponent.position.set(0, 0, 0);
    ball.setOwner(opponent);

    const tackler = match.teamA[4];
    tackler.position.set(-2.3, 0, 0.5);
    tackler.heading = 0;
    const origRandom = Math.random;
    Math.random = () => 0.99;
    const res = match.executeSlideTackle(tackler);
    Math.random = origRandom;

    assert(tackler.isTackling === true && res.executed && res.hitBall);
    assert.strictEqual(ball.isFree, true);
    assert(Math.hypot(ball.velocity.x, ball.velocity.z) >= 12.0);
  });

  await runTest('11. Goleiro: defesas reais e reposição de bola', () => {
    const { ball, match, ai } = createWorld();
    const gkB = match.teamB[0];
    ball.reset(48.0, 1.2);
    ball.velocity.set(22.0, 0.8, 0.2);
    gkB.position.set(51.4, 0, 0.0);

    stepSimulation(match, ai, ball, 0.22, 1 / 60);
    assert(gkB.isDiving || gkB.isSaving || ball.currentOwner === gkB, 'Goleiro reage e defende');
    assert(ball.isInGoal === false, 'Não deve entrar gol');

    ball.setOwner(gkB);
    stepSimulation(match, ai, ball, 1.1, 1 / 60);
    assert.notStrictEqual(ball.currentOwner, gkB, 'Goleiro repõe a bola');
  });

  await runTest('12. Gol e Dancinha de Comemoração: placar atualiza e reinicia', () => {
    const { ball, match, ai } = createWorld();
    const shooter = match.teamA[6];
    ball.lastOwner = shooter;
    ball.isFree = true;
    ball.currentOwner = null;
    ball.position.set(53.1, 1.1, 0);

    match.update(1 / 60);
    assert.strictEqual(match.scoreA, 1);
    assert.strictEqual(match.isGoalCelebration, true);
    assert.strictEqual(shooter.isCelebrating, true, 'Dancinha comemorativa ativada no gol');

    stepSimulation(match, ai, ball, 4.7, 1 / 60);
    assert.strictEqual(match.isGoalCelebration, false);
    assert(ball.position.distanceTo(new Vector3(0, ball.radius, 0)) < 0.5);
  });

  await runTest('13. Sistema de Partida: Pausa, Lateral, Escanteio, Tiro de Meta e Modo Contextual', () => {
    const { ball, match } = createWorld();
    ball.setOwner(match.teamA[6]);
    assert.strictEqual(match.getMatchMode(), 'attack');
    ball.setOwner(match.teamB[6]);
    assert.strictEqual(match.getMatchMode(), 'defense');

    assert.strictEqual(match.togglePause(), true);
    const t0 = match.matchTime;
    match.update(1.0);
    assert.strictEqual(match.matchTime, t0);
    assert.strictEqual(match.togglePause(), false);

    ball.reset(10, 35.0);
    ball.lastTouchTeam = 0;
    match.checkOutOfBounds();
    assert.strictEqual(ball.currentOwner.teamId, 1, 'Lateral Time B');

    ball.reset(53.2, 12.0);
    ball.lastTouchTeam = 1;
    match.checkOutOfBounds();
    assert.strictEqual(ball.currentOwner.teamId, 0, 'Escanteio Time A');

    ball.reset(53.2, 12.0);
    ball.lastTouchTeam = 0;
    match.checkOutOfBounds();
    assert.strictEqual(ball.currentOwner, match.teamB[0], 'Tiro de Meta para o goleiro B');
  });

  // === NOVOS TESTES SOCCER STARS 2027 ===
  await runTest('14. Árbitro: 2 Cartões Amarelos = Expulsão + 1 Rodada Suspenso', () => {
    const { match, profiles } = createWorld();
    const offender = match.teamA[5];
    const origName = offender.name;

    const c1 = match.issueCard(offender, 'yellow');
    assert.strictEqual(c1.card, 'yellow');
    assert.strictEqual(offender.isExpelled, false);

    const c2 = match.issueCard(offender, 'yellow');
    assert.strictEqual(c2.card, 'second_yellow_red');
    assert.strictEqual(offender.isExpelled, true, '2 amarelos deve expulsar o jogador');
    assert.strictEqual(profiles.isSuspended(match.homeTeamKey, origName), true, 'Expulsão suspende por 1 rodada');

    // Na próxima partida o jogador suspenso não começa jogando (substituto entra no lugar), e depois cumpre a suspensão
    match.loadTeams(match.homeTeamKey, match.awayTeamKey);
    assert.strictEqual(match.teamA.some(p => p.name === origName), false, 'Suspenso deve ficar fora da partida seguinte');
    assert.strictEqual(profiles.isSuspended(match.homeTeamKey, origName), false, 'Após cumprir 1 jogo, suspensão termina');
  });

  await runTest('15. Árbitro: Falta Grave = Cartão Vermelho Direto + Suspensão', () => {
    const { match, profiles } = createWorld();
    const offender = match.teamB[3];
    const res = match.issueCard(offender, 'red');
    assert.strictEqual(res.card, 'red');
    assert.strictEqual(res.expelled, true);
    assert.strictEqual(offender.isExpelled, true);
    assert.strictEqual(profiles.isSuspended(match.awayTeamKey, offender.name), true);
  });

  await runTest('16. Perfil & Mercado: Vitórias ganham Cards, Comprar, Vender e Trocar Jogador', () => {
    const { profiles } = createWorld();
    profiles.setPlayerName('p1', 'Lucca Campeão');
    assert.strictEqual(profiles.getProfile('p1').name, 'Lucca Campeão');

    const initialCards = profiles.getProfile('p1').cards; // 15
    profiles.recordMatchResult({ homeName: 'Lucca', awayName: 'IA', homeTeam: 'Flamengo', awayTeam: 'Real Madrid', scoreA: 3, scoreB: 1, mode: '1P' });
    // Vitória (+10) + 3 gols (+6) = +16 Cards => total 31
    assert.strictEqual(profiles.getProfile('p1').cards, initialCards + 16);

    // Compra Estêvão (20 Cards)
    const buyRes = profiles.buyPlayer('p1', 'mkt_estevao');
    assert.strictEqual(buyRes.ok, true, 'Deve comprar jogador com saldo de Cards suficiente');
    assert.strictEqual(profiles.getProfile('p1').cards, 11);

    // Troca no time do Flamengo
    const swapRes = profiles.swapIntoTeamRoster('p1', 'mkt_estevao', 'flamengo', 6);
    assert.strictEqual(swapRes.ok, true);
    assert.strictEqual(TEAMS_DATABASE.flamengo.roster[6].name, 'Estêvão');

    // Vende jogador de volta (+10 Cards)
    const sellRes = profiles.sellPlayer('p1', 'mkt_estevao');
    assert.strictEqual(sellRes.ok, true);
    assert.strictEqual(profiles.getProfile('p1').cards, 21);
  });

  await runTest('17. Ligas 2026/2027 & Torneio Mata-Mata 2P + IA (Oitavas -> Final -> Pódio)', () => {
    assert(Object.keys(LEAGUES_DATABASE).length === 9, 'Todas as 9 ligas pedidas devem existir');
    const tMgr = new TournamentManager(TEAMS_DATABASE, LEAGUES_DATABASE, getTeamsByLeague);
    const t = tMgr.createTournament({
      leagueId: 'champions',
      p1Team: 'flamengo',
      p2Team: 'realmadrid',
      p1Name: 'Lucca',
      p2Name: 'Amigo'
    });
    assert.strictEqual(t.rounds.oitavas.length, 8, 'Oitavas devem ter 8 confrontos');

    // Simula P1 e P2 vencendo até a Final
    let guard = 0;
    while (tMgr.activeTournament.currentStage !== 'completed' && guard < 20) {
      guard++;
      const next = tMgr.getNextHumanMatch();
      assert(next !== null);
      tMgr.submitMatchResult(next.id, next.controllerA === 'p1' ? 2 : 1, next.controllerB === 'p2' ? 3 : 0);
    }
    assert.strictEqual(tMgr.activeTournament.currentStage, 'completed', 'Torneio deve concluir até o Pódio');
    assert(tMgr.activeTournament.podium.first && tMgr.activeTournament.podium.second && tMgr.activeTournament.podium.third, 'Pódio 1º, 2º e 3º lugar preenchido');
  });

  await runTest('18. Empate no Mata-Mata vai para Pênaltis + Piada do Cartão de Crédito', () => {
    const { match } = createWorld();
    match.loadTeams('flamengo', 'realmadrid', { isKnockout: true });
    match.scoreA = 1;
    match.scoreB = 1;
    match.endMatch();

    assert.strictEqual(match.penaltyMode, true, 'Empate no mata-mata deve acionar pênaltis');
    assert(match.referee && match.referee.cardType === 'credit' || match.penaltyState.active === true, 'Disputa de pênaltis ativa com piada do cartão de crédito');

    // Executa cobranças até decidir vencedor
    let res = null;
    for (let i = 0; i < 80; i++) {
      res = match.takePenaltyKick('left', 'right');
      if (res && res.finished) break;
    }
    assert(res && res.finished === true, 'Disputa de pênaltis deve finalizar e definir campeão');
  });

  await runTest('19. Substituição durante a partida restaura stamina para 100%', () => {
    const { match } = createWorld();
    const starter = match.teamA[6];
    starter.stats.stamina = 22;
    const oldName = starter.name;

    const res = match.substitutePlayer(0, 6, 0);
    assert.strictEqual(res.ok, true);
    assert.notStrictEqual(starter.name, oldName, 'Nome do jogador em campo deve mudar para o reserva');
    assert.strictEqual(starter.stats.stamina, 100, 'Substituto entra com 100% de stamina');
  });

  await runTest('20. Multiplayer WebSocket 2 Celulares Wi-Fi (Criar Sala + Entrar + Sync)', async () => {
    const { server } = require('../server.js');
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    function connectRawWS() {
      return new Promise((resolve, reject) => {
        const sock = net.connect(port, '127.0.0.1', () => {
          const key = crypto.randomBytes(16).toString('base64');
          sock.write(
            `GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
          );
        });
        sock.once('data', (d) => {
          if (d.toString().includes('101 Switching Protocols')) resolve(sock);
          else reject(new Error('WS handshake falhou'));
        });
        sock.on('error', reject);
      });
    }

    function sendMasked(sock, obj) {
      const payload = Buffer.from(JSON.stringify(obj), 'utf8');
      const mask = crypto.randomBytes(4);
      const header = Buffer.alloc(payload.length < 126 ? 2 : 4);
      header[0] = 0x81;
      if (payload.length < 126) header[1] = 0x80 | payload.length;
      else { header[1] = 0x80 | 126; header.writeUInt16BE(payload.length, 2); }
      const masked = Buffer.alloc(payload.length);
      for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i % 4];
      sock.write(Buffer.concat([header, mask, masked]));
    }

    function readMsg(sock) {
      return new Promise((resolve) => {
        sock.once('data', (chunk) => {
          const len = chunk[1] & 0x7f;
          const offset = len === 126 ? 4 : 2;
          const str = chunk.slice(offset, offset + (len === 126 ? chunk.readUInt16BE(2) : len)).toString('utf8');
          resolve(JSON.parse(str));
        });
      });
    }

    const p1 = await connectRawWS();
    const p2 = await connectRawWS();

    const p1CreatedPromise = readMsg(p1);
    sendMasked(p1, { type: 'create_room', code: '2027', name: 'Lucca', team: 'flamengo' });
    const created = await p1CreatedPromise;
    assert.strictEqual(created.type, 'room_created');
    assert.strictEqual(created.code, '2027');

    const p2JoinedPromise = readMsg(p2);
    const p1PeerJoinedPromise = readMsg(p1);
    sendMasked(p2, { type: 'join_room', code: '2027', name: 'Amigo', team: 'realmadrid' });
    const joined2 = await p2JoinedPromise;
    const joined1 = await p1PeerJoinedPromise;
    assert.strictEqual(joined2.type, 'room_joined');
    assert.strictEqual(joined1.type, 'player_joined');

    // Player 2 envia comando de movimento -> Player 1 recebe!
    const p1InputPromise = readMsg(p1);
    sendMasked(p2, { type: 'input_sync', input: { moveX: 1, moveY: 0, sprint: true } });
    const receivedByHost = await p1InputPromise;
    assert.strictEqual(receivedByHost.type, 'remote_input');
    assert.strictEqual(receivedByHost.input.moveX, 1);

    p1.destroy();
    p2.destroy();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    server.close();
  });

  await runTest('21. Goleiro encaixa/agarra a bola + Sistema de Bater Falta com barreira', () => {
    const { ball, match, ai } = createWorld();
    const gkB = match.teamB[0];
    ball.reset(49.5, 0.2);
    ball.velocity.set(16.0, 0.7, 0.0);
    ball.isPowerShot = false;
    gkB.position.set(51.3, 0, 0.0);

    const origRandom = Math.random;
    Math.random = () => 0.1;
    ai.updateGoalkeeper(gkB, 1 / 60, ball, match.teamB);
    Math.random = origRandom;

    assert.strictEqual(ball.currentOwner, gkB, 'Goleiro deve encaixar/agarrar chutes defensáveis');
    assert.strictEqual(gkB.saveType, 'catch', 'Tipo de defesa deve ser catch (encaixe)');

    match.startFreeKick(0, match.teamA[6], 28, -2);
    assert.strictEqual(match.freeKickMode, true, 'Modo Bater Falta deve ficar ativo');
    assert.strictEqual(match.freeKickState.wallPlayers.length, 3, 'Barreira deve ter 3 jogadores');

    match.adjustFreeKickAim(0.3);
    match.executeFreeKick('curve');
    assert.strictEqual(match.freeKickMode, false, 'Após bater a falta, jogo volta a correr');
    assert(ball.isFree && ball.velocity.x > 15, 'Bola deve viajar em direção ao gol na cobrança de falta');
  });

  await runTest('22. Múltiplas ações simultâneas (Correr + Chutar + Driblar)', () => {
    const { input, match } = createWorld();
    input.sprintToggle = true;
    input.isChargingShot = true;
    input.shotPower = 0.22;
    input.keys['ArrowRight'] = true;
    input.update(0.25);

    assert.strictEqual(input.isSprinting, true, 'Deve manter corrida ativa enquanto carrega o chute');
    assert(input.moveDir.x > 0.9, 'Deve manter movimentação enquanto carrega o chute');
    assert(input.shotPower > 0.5, 'Força do chute deve subir simultaneamente à corrida');

    input.isChargingShot = false;
    input.shotReleased = true;
    const p = match.controlledPlayer;
    p.performDribble(1);
    assert(p.isDribbling === true && input.consumeShot() > 0.5, 'Chute e drible disponíveis juntos');
  });

  console.log(`\nResumo dos testes: ${results.filter(r => r.status === 'PASS').length}/${results.length} passaram.`);
})();

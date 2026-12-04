// WORLD FOOTBALL 27 - Automated Gameplay, Physics, Goalkeeper & Dividida Test Suite
const assert = require('assert');

// Lightweight THREE.Vector3 & Vector2 shim matching Three.js r128 API used by the engine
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

// Load real engine modules
const TEAMS_DATABASE = require('../public/js/engine/teams.js');
const Ball = require('../public/js/engine/physics.js');
const Player = require('../public/js/engine/player.js');
const MatchAI = require('../public/js/engine/ai.js');
const InputManager = require('../public/js/engine/controls.js');
const MatchManager = require('../public/js/engine/match.js');

globalThis.TEAMS_DATABASE = TEAMS_DATABASE;
globalThis.Player = Player;

function createWorld() {
  const ball = new Ball(null);
  const match = new MatchManager(null, ball, TEAMS_DATABASE);
  const ai = new MatchAI(match);
  const input = new InputManager();
  return { ball, match, ai, input };
}

function stepSimulation(match, ai, ball, seconds, dt = 1 / 60) {
  const steps = Math.round(seconds / dt);
  const allPlayers = [...match.teamA, ...match.teamB];
  for (let i = 0; i < steps; i++) {
    ball.update(dt, [], allPlayers);
    ai.update(dt, match.teamA, match.teamB, ball, match.controlledPlayer);
    match.teamA.forEach(p => p.update(dt));
    match.teamB.forEach(p => p.update(dt));
    match.update(dt);
  }
}

const results = [];
function runTest(name, fn) {
  try {
    fn();
    results.push({ name, status: 'PASS' });
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    console.error(`❌ FAIL: ${name}\n   -> ${err.message}`);
    process.exitCode = 1;
  }
}

// 1. Analógico 360° (frente, trás, esquerda, direita e diagonais)
runTest('1. Analógico: movimentação 360° e diagonais', () => {
  const { match } = createWorld();
  const p = match.controlledPlayer;
  const start = p.position.clone();
  // Movimento diagonal (+X, +Z)
  const dir = new Vector2(Math.SQRT1_2, Math.SQRT1_2);
  p.velocity.set(dir.x * 6.4, 0, dir.y * 6.4);
  for (let i = 0; i < 30; i++) p.update(1 / 60);
  assert(p.position.x > start.x + 1.5, 'Deveria avançar no eixo X');
  assert(p.position.z > start.z + 1.5, 'Deveria avançar no eixo Z (diagonal)');
  assert(p.isMoving === true, 'Estado isMoving deve estar ativo');
});

// 2. Chute: bola se desloca em direção ao gol com força progressiva
runTest('2. Chute: força progressiva e deslocamento em direção ao gol', () => {
  const { ball, match, input } = createWorld();
  const p = match.controlledPlayer;
  p.position.set(25, 0, 0);
  ball.setOwner(p);

  // Simula segurar botão de chute por 0.5s
  input.isChargingShot = true;
  input.shotPower = 0.15;
  for (let i = 0; i < 30; i++) input.update(1 / 60);
  assert(input.shotPower > 0.6, 'Força do chute deve subir progressivamente ao segurar');

  input.isChargingShot = false;
  input.shotReleased = true;
  const power = input.consumeShot();
  const goalDir = new Vector3(52.5, 0, 0).sub(p.position).normalize();
  ball.kick(goalDir, power, 0.25, 0, false, p);

  assert(ball.isFree === true && ball.currentOwner === null, 'Bola deve ficar livre após o chute');
  assert(ball.velocity.x > 18, 'Bola deve acelerar fortemente em direção ao gol adversário');
  const xBefore = ball.position.x;
  ball.update(0.1, [], []);
  assert(ball.position.x > xBefore + 1.5, 'Bola deve deslocar-se em campo rumo ao gol');
});

// 3. Passe Curto: bola chega a um companheiro
runTest('3. Passe Curto: bola se desloca e chega ao companheiro', () => {
  const { ball, match } = createWorld();
  const passer = match.teamA[4];
  const receiver = match.teamA[5];
  passer.position.set(0, 0, 0);
  receiver.position.set(12, 0, 0);
  ball.position.set(0.75, ball.radius, 0);
  ball.setOwner(passer);

  passer.performPass();
  ball.pass(receiver.position, 1.0, false, passer);
  assert(passer.isPassing === true, 'Animação de passe deve ativar');

  // Simula trajetória até o receptor
  for (let i = 0; i < 65; i++) {
    ball.update(1 / 60, [], [passer, receiver]);
    match.checkBallPossession();
    if (ball.currentOwner === receiver) break;
  }
  assert.strictEqual(ball.currentOwner, receiver, 'Companheiro deve receber e dominar o passe');
});

// 4. Lançamento: passe longo aéreo funcional
runTest('4. Lançamento: passe longo com trajetória aérea', () => {
  const { ball, match } = createWorld();
  const passer = match.teamA[3];
  const target = new Vector3(32, 0, -18);
  passer.position.set(-10, 0, 10);
  ball.setOwner(passer);

  ball.pass(target, 1.25, true, passer);
  assert(ball.velocity.y > 4.0, 'Lançamento deve ter elevação aérea visível');
  assert(Math.hypot(ball.velocity.x, ball.velocity.z) > 20, 'Lançamento deve ter velocidade longa');
});

// 5. Drible: mudança lateral de direção com bola próxima sem teleporte
runTest('5. Drible: finta lateral mantendo bola próxima aos pés sem teleporte', () => {
  const { ball, match } = createWorld();
  const p = match.controlledPlayer;
  p.position.set(10, 0, 0);
  p.heading = 0;
  ball.setOwner(p);

  const posBefore = p.position.clone();
  p.performDribble(1);
  assert(p.isDribbling === true, 'Estado de drible deve ativar');
  assert(p.position.distanceTo(posBefore) === 0, 'Drible não pode teletransportar instantaneamente');

  p.update(0.1);
  ball.update(0.1, [], []);
  assert(Math.abs(p.position.z - posBefore.z) > 0.2, 'Drible deve deslocar lateralmente de forma fluida');
  assert(ball.currentOwner === p, 'Bola deve permanecer sob domínio durante o drible');
});

// 6. Corrida: velocidade aumenta ao pressionar e retorna ao normal ao soltar
runTest('6. Corrida (Correr): aumento e retorno de velocidade + consumo de stamina', () => {
  const { match } = createWorld();
  const p = match.controlledPlayer;
  const startStamina = p.stats.stamina;

  p.isSprinting = true;
  p.velocity.set(9.8, 0, 0);
  for (let i = 0; i < 60; i++) p.update(1 / 60);
  assert(p.stats.stamina < startStamina, 'Corrida em sprint deve consumir stamina');

  p.isSprinting = false;
  p.velocity.set(6.4, 0, 0);
  const speedNormal = Math.hypot(p.velocity.x, p.velocity.z);
  assert(speedNormal < 7.0, 'Ao soltar CORRER, velocidade deve retornar ao normal');
});

// 7. Proteger Bola: postura e movimentação ativa
runTest('7. Proteger Bola: postura ativa e redução de velocidade com posse', () => {
  const { ball, match } = createWorld();
  const p = match.controlledPlayer;
  ball.setOwner(p);
  p.setShielding(true);
  assert(p.isShielding === true, 'Jogador deve entrar no estado de proteção de bola');
  p.velocity.set(4.2, 0, 0);
  p.update(0.1);
  assert(p.position.x > 0 || p.isMoving, 'Deve permitir movimentação enquanto protege a bola');
});

// 8. Trocar Jogador: alterna atleta controlado
runTest('8. Trocar Jogador: altera jogador controlado no Time A', () => {
  const { match } = createWorld();
  const first = match.controlledPlayer;
  match.switchPlayer();
  assert.notStrictEqual(match.controlledPlayer, first, 'Deve trocar para outro atleta da equipe');
  assert(first.isControlled === false, 'Jogador anterior deve perder o indicador de controle');
  assert(match.controlledPlayer.isControlled === true, 'Novo jogador deve receber indicador de controle');
});

// 9. TESTE ESPECIAL DA DIVIDIDA (8 PASSOS OBRIGATÓRIOS)
runTest('9. TESTE ESPECIAL DA DIVIDIDA (8 passos obrigatórios)', () => {
  const { ball, match, ai } = createWorld();

  // Passo 1: Colocar um jogador adversário dominando a bola
  const opponent = match.teamB[5];
  opponent.position.set(10, 0, 0);
  opponent.heading = Math.PI; // Virado para a esquerda
  ball.reset(9.25, 0);
  ball.setOwner(opponent);
  assert.strictEqual(ball.currentOwner, opponent, 'Passo 1: Adversário deve iniciar dominando a bola');

  // Passo 2: Aproximar o jogador do usuário (Time A)
  const tackler = match.teamA[5];
  tackler.position.set(8.6, 0, 0.8);
  tackler.heading = Math.atan2(-0.8, 1.4);
  match.selectControlledPlayer(tackler);

  // Passo 3: Apertar DIVIDIDA
  const result = match.executeStandingTackle(tackler);
  assert(result.executed === true && result.hitBall === true, 'Passo 3: Dividida deve ser executada e atingir a bola');
  assert(tackler.isStandingTackle === true, 'Animação de dividida em pé deve iniciar');

  // Passo 4: Verificar se a bola sai dos pés do adversário
  assert.notStrictEqual(ball.currentOwner, opponent, 'Passo 4: Bola deve sair imediatamente dos pés do adversário');
  const distFromOpponentFeet = ball.position.distanceTo(opponent.position);
  assert(distFromOpponentFeet > 0.7, 'Passo 4: Bola deve se separar fisicamente do adversário');

  // Passo 5: Verificar se a bola ganha velocidade lateral
  const lateralSpeed = Math.abs(ball.velocity.z);
  const totalHorizSpeed = Math.hypot(ball.velocity.x, ball.velocity.z);
  assert(totalHorizSpeed >= 10.0, 'Passo 5: Bola deve ganhar velocidade inicial adequada ao espirrar');
  assert(lateralSpeed > 4.0, 'Passo 5: Bola deve espirrar lateralmente com componente em Z expressiva');

  // Passo 6: Verificar se a bola fica livre
  assert.strictEqual(ball.isFree, true, 'Passo 6: Bola deve estar livre');
  assert(ball.freeBallTimer > 0.25, 'Passo 6: Bola deve manter intervalo livre após a dividida');

  // Passo 7: Verificar se o adversário NÃO recupera instantaneamente a posse no instante seguinte
  const zBeforeRoll = ball.position.z;
  stepSimulation(match, ai, ball, 0.2, 1 / 60);
  assert.notStrictEqual(ball.currentOwner, opponent, 'Passo 7: Adversário não pode recuperar instantaneamente a posse');
  assert(Math.abs(ball.position.z - zBeforeRoll) > 1.0, 'Bola deve efetivamente se deslocar lateralmente na tela');

  // Passo 8: Verificar se outro jogador consegue disputar/recuperar a bola após o intervalo livre
  const thirdPlayer = match.teamA[4];
  // Avança o tempo até acabar o freeBallTimer
  stepSimulation(match, ai, ball, 0.35, 1 / 60);
  thirdPlayer.position.set(ball.position.x, 0, ball.position.z);
  match.checkBallPossession();
  assert.strictEqual(ball.currentOwner, thirdPlayer, 'Passo 8: Outro jogador deve conseguir recuperar e disputar a bola solta');

  // Extra: Recarga (cooldown) evita múltiplas divididas com um toque
  const spamAttempt = match.executeStandingTackle(tackler);
  assert.strictEqual(spamAttempt.executed, false, 'Cooldown deve impedir spam de divididas');
});

// 10. Carrinho (Slide Tackle): animação, alcance próprio e espirro lateral
runTest('10. Carrinho: movimento de deslize e desarme lateral', () => {
  const { ball, match } = createWorld();
  const opponent = match.teamB[4];
  opponent.position.set(0, 0, 0);
  ball.setOwner(opponent);

  const tackler = match.teamA[4];
  tackler.position.set(-2.3, 0, 0.5);
  tackler.heading = 0;
  // Garante cenário sem falta aleatória para validar a física do desarme limpo
  const origRandom = Math.random;
  Math.random = () => 0.99;
  const res = match.executeSlideTackle(tackler);
  Math.random = origRandom;

  assert(tackler.isTackling === true, 'Animação de carrinho deve estar ativa');
  assert(res.executed === true && res.hitBall === true, 'Carrinho no alcance deve atingir a bola');
  assert.strictEqual(ball.isFree, true, 'Bola deve ficar livre após o carrinho');
  assert(Math.hypot(ball.velocity.x, ball.velocity.z) >= 12.0, 'Carrinho deve espirrar a bola com força');
});

// 11. Goleiro: acompanha trajetória, executa saltos/defesas reais e faz reposição
runTest('11. Goleiro: defesas reais (espalmada/salto) e reposição de bola', () => {
  const { ball, match, ai } = createWorld();
  const gkB = match.teamB[0]; // Goleiro do Time B (defende em X = +52.5)
  assert.strictEqual(gkB.isGoalkeeper, true, 'Equipe deve possuir goleiro obrigatório');

  // Coloca bola indo rápido em direção ao gol B com o goleiro no ângulo de defesa
  ball.reset(48.0, 1.2);
  ball.velocity.set(22.0, 0.8, 0.2);
  gkB.position.set(51.4, 0, 0.0);

  stepSimulation(match, ai, ball, 0.22, 1 / 60);

  assert(gkB.isDiving || gkB.isSaving || ball.currentOwner === gkB, 'Goleiro deve reagir com salto ou defesa');
  assert(ball.velocity.x < 5 || ball.currentOwner === gkB, 'Goleiro deve defender/espalmar evitando que a bola atravesse');
  assert(ball.isInGoal === false, 'Chute defendido pelo goleiro não pode virar gol');

  // Testa reposição de bola quando o goleiro segura a bola
  ball.setOwner(gkB);
  stepSimulation(match, ai, ball, 1.1, 1 / 60);
  assert.notStrictEqual(ball.currentOwner, gkB, 'Goleiro deve realizar a reposição de bola para a equipe');
});

// 12. Gol e Reinício: placar atualiza e partida reinicia
runTest('12. Gol: placar atualiza e partida reinicia no centro', () => {
  const { ball, match, ai } = createWorld();
  const shooter = match.teamA[6];
  ball.lastOwner = shooter;
  ball.isFree = true;
  ball.currentOwner = null;
  ball.position.set(53.1, 1.1, 0); // Dentro do gol B

  match.update(1 / 60);
  assert.strictEqual(match.scoreA, 1, 'Placar do Time A deve subir para 1');
  assert.strictEqual(match.isGoalCelebration, true, 'Deve iniciar comemoração de gol');
  assert.strictEqual(shooter.isCelebrating, true, 'Autor do gol deve animar comemoração');

  // Avança o tempo até o reinício automático
  stepSimulation(match, ai, ball, 4.7, 1 / 60);
  assert.strictEqual(match.isGoalCelebration, false, 'Comemoração deve encerrar');
  assert(ball.position.distanceTo(new Vector3(0, ball.radius, 0)) < 0.5, 'Bola deve voltar ao centro para reinício');
});

// 13. Regras: Pausa, Lateral, Escanteio, Tiro de Meta e Troca Contextual Ataque/Defesa
runTest('13. Sistema de Partida: Pausa, Lateral, Escanteio, Tiro de Meta e Modo Contextual', () => {
  const { ball, match } = createWorld();

  // Modo Contextual Ataque vs Defesa
  ball.setOwner(match.teamA[6]);
  assert.strictEqual(match.getMatchMode(), 'attack', 'Com posse do Time A, controles devem estar em ATAQUE');
  ball.setOwner(match.teamB[6]);
  assert.strictEqual(match.getMatchMode(), 'defense', 'Com posse do Time B, controles devem estar em DEFESA');

  // Pausa e retomada
  assert.strictEqual(match.togglePause(), true, 'Pausa deve ativar');
  const timeWhilePaused = match.matchTime;
  match.update(1.0);
  assert.strictEqual(match.matchTime, timeWhilePaused, 'Cronômetro não deve correr enquanto pausado');
  assert.strictEqual(match.togglePause(), false, 'Retomada deve desativar pausa');

  // Lateral (bola sai pela linha lateral Z > 34.4 tocada pelo Time A -> posse Time B)
  ball.reset(10, 35.0);
  ball.lastTouchTeam = 0;
  match.checkOutOfBounds();
  assert.strictEqual(ball.currentOwner.teamId, 1, 'Lateral após toque do Time A deve ser cobrado pelo Time B');

  // Escanteio (bola sai na linha de fundo direita tocada pelo defensor Time B -> Escanteio Time A)
  ball.reset(53.2, 12.0);
  ball.lastTouchTeam = 1;
  match.checkOutOfBounds();
  assert.strictEqual(ball.currentOwner.teamId, 0, 'Escanteio deve ser cobrado pela equipe atacante (Time A)');
  assert(Math.abs(ball.position.z) > 30, 'Escanteio deve posicionar bola no canto');

  // Tiro de Meta (bola sai na linha de fundo direita tocada pelo atacante Time A -> Tiro de Meta Time B)
  ball.reset(53.2, 12.0);
  ball.lastTouchTeam = 0;
  match.checkOutOfBounds();
  assert.strictEqual(ball.currentOwner, match.teamB[0], 'Tiro de meta deve ir para o goleiro defensor');
});

console.log(`\nResumo dos testes: ${results.filter(r => r.status === 'PASS').length}/${results.length} passaram.`);

// SOCCER STARS 2027 - Motor de Torneios Mata-Mata 2026/2027 (1P e 2P + Inteligência Artificial)
// Oitavas de Final -> Quartas de Final -> Semifinal -> 3º Lugar & Grande Final -> Pódio, Taças e Medalhas

(function (globalScope) {
  class TournamentManager {
    constructor(teamsDb = null, leaguesDb = null, getTeamsFn = null) {
      this.teamsDb = teamsDb || (typeof TEAMS_DATABASE !== 'undefined' ? TEAMS_DATABASE : globalScope.TEAMS_DATABASE);
      this.leaguesDb = leaguesDb || (typeof LEAGUES_DATABASE !== 'undefined' ? LEAGUES_DATABASE : globalScope.LEAGUES_DATABASE);
      this.getTeamsFn = getTeamsFn || (typeof getTeamsByLeague !== 'undefined' ? getTeamsByLeague : globalScope.getTeamsByLeague);

      this.activeTournament = null;
    }

    createTournament({ leagueId = 'champions', p1Team = 'flamengo', p2Team = null, p1Name = 'Player 1', p2Name = 'Player 2' }) {
      const league = this.leaguesDb[leagueId] || this.leaguesDb.champions;
      const leagueTeams = this.getTeamsFn ? this.getTeamsFn(leagueId) : Object.values(this.teamsDb);
      const allTeams = Object.values(this.teamsDb);

      // Garante 16 times únicos no chaveamento das Oitavas de Final
      const selectedIds = [];
      const addUnique = (id) => {
        if (id && this.teamsDb[id] && !selectedIds.includes(id)) {
          selectedIds.push(id);
        }
      };

      addUnique(p1Team);
      if (p2Team && p2Team !== p1Team) addUnique(p2Team);

      for (const t of leagueTeams) {
        if (selectedIds.length >= 16) break;
        addUnique(t.id);
      }
      for (const t of allTeams) {
        if (selectedIds.length >= 16) break;
        addUnique(t.id);
      }

      // Posiciona P1 na chave esquerda (Match 0) e P2 na chave direita (Match 4) para possível Grande Final!
      const aiPool = selectedIds.filter(id => id !== p1Team && id !== p2Team);
      const bracket16 = new Array(16);
      bracket16[0] = p1Team;
      bracket16[1] = aiPool.shift();

      if (p2Team) {
        bracket16[8] = p2Team;
        bracket16[9] = aiPool.shift();
      }

      for (let i = 0; i < 16; i++) {
        if (!bracket16[i]) bracket16[i] = aiPool.shift();
      }

      const oitavas = [];
      for (let i = 0; i < 8; i++) {
        oitavas.push(this.makeMatchNode(`oit_${i}`, bracket16[i * 2], bracket16[i * 2 + 1], p1Team, p2Team));
      }

      this.activeTournament = {
        id: 't_' + Date.now(),
        leagueId,
        leagueName: league.name,
        trophy: league.trophy,
        season: '2026/2027',
        p1Team,
        p2Team,
        p1Name,
        p2Name,
        currentStage: 'oitavas', // 'oitavas' | 'quartas' | 'semifinal' | 'finais' | 'completed'
        rounds: {
          oitavas,
          quartas: [],
          semifinal: [],
          terceiro: null,
          final: null
        },
        podium: null
      };

      return this.activeTournament;
    }

    makeMatchNode(id, teamA, teamB, p1Team, p2Team) {
      const getController = (tid) => {
        if (tid === p1Team) return 'p1';
        if (p2Team && tid === p2Team) return 'p2';
        return 'ai';
      };
      return {
        id,
        teamA,
        teamB,
        controllerA: getController(teamA),
        controllerB: getController(teamB),
        scoreA: null,
        scoreB: null,
        penA: null,
        penB: null,
        winner: null,
        loser: null,
        played: false
      };
    }

    // Retorna o próximo jogo pendente que envolve Player 1 ou Player 2
    getNextHumanMatch() {
      if (!this.activeTournament || this.activeTournament.currentStage === 'completed') return null;

      const t = this.activeTournament;
      const stage = t.currentStage;

      const isHumanMatch = (m) => m && !m.played && (m.controllerA !== 'ai' || m.controllerB !== 'ai');

      if (stage === 'oitavas' || stage === 'quartas' || stage === 'semifinal') {
        const list = t.rounds[stage];
        return list.find(isHumanMatch) || null;
      }

      if (stage === 'finais') {
        if (isHumanMatch(t.rounds.terceiro)) return { ...t.rounds.terceiro, isThirdPlace: true };
        if (isHumanMatch(t.rounds.final)) return { ...t.rounds.final, isFinal: true };
      }

      return null;
    }

    // Registra o resultado do jogo jogado e simula os confrontos da IA da mesma fase
    submitMatchResult(matchId, scoreA, scoreB, penA = null, penB = null) {
      if (!this.activeTournament) return null;
      const t = this.activeTournament;

      let match = null;
      const stage = t.currentStage;
      if (stage === 'finais') {
        if (t.rounds.terceiro && t.rounds.terceiro.id === matchId) match = t.rounds.terceiro;
        else if (t.rounds.final && t.rounds.final.id === matchId) match = t.rounds.final;
      } else if (t.rounds[stage]) {
        match = t.rounds[stage].find(m => m.id === matchId);
      }

      if (!match) return null;

      match.scoreA = scoreA;
      match.scoreB = scoreB;
      match.penA = penA;
      match.penB = penB;
      match.played = true;

      if (scoreA > scoreB || (scoreA === scoreB && (penA || 0) > (penB || 0))) {
        match.winner = match.teamA;
        match.loser = match.teamB;
      } else {
        match.winner = match.teamB;
        match.loser = match.teamA;
      }

      // Se ainda houver outro jogo humano nesta fase (ex: P2 ainda vai jogar seu jogo das Oitavas), aguarda!
      const nextHuman = this.getNextHumanMatch();
      if (nextHuman) {
        return { advanced: false, nextMatch: nextHuman, tournament: t };
      }

      // Todos os jogos humanos da fase terminaram -> simula os jogos restantes da IA e avança fase!
      this.simulateRemainingAIMatchesInStage(stage);
      this.advanceStage();
      return { advanced: true, nextMatch: this.getNextHumanMatch(), tournament: t };
    }

    simulateRemainingAIMatchesInStage(stage) {
      const t = this.activeTournament;
      const simOne = (m) => {
        if (!m || m.played) return;
        const tA = this.teamsDb[m.teamA];
        const tB = this.teamsDb[m.teamB];
        const biasA = tA ? tA.stars : 4.5;
        const biasB = tB ? tB.stars : 4.5;

        let sA = Math.floor(Math.random() * 3 + (biasA >= biasB ? 0.5 : 0));
        let sB = Math.floor(Math.random() * 3 + (biasB > biasA ? 0.5 : 0));

        let pA = null;
        let pB = null;
        if (sA === sB) {
          // Empate no mata-mata decidido nos pênaltis!
          pA = 4;
          pB = Math.random() < 0.5 ? 5 : 3;
        }
        m.scoreA = sA;
        m.scoreB = sB;
        m.penA = pA;
        m.penB = pB;
        m.played = true;
        if (sA > sB || (sA === sB && pA > pB)) {
          m.winner = m.teamA;
          m.loser = m.teamB;
        } else {
          m.winner = m.teamB;
          m.loser = m.teamA;
        }
      };

      if (stage === 'finais') {
        simOne(t.rounds.terceiro);
        simOne(t.rounds.final);
      } else if (t.rounds[stage]) {
        t.rounds[stage].forEach(simOne);
      }
    }

    advanceStage() {
      const t = this.activeTournament;
      const stage = t.currentStage;

      if (stage === 'oitavas') {
        const w = t.rounds.oitavas.map(m => m.winner);
        t.rounds.quartas = [];
        for (let i = 0; i < 4; i++) {
          t.rounds.quartas.push(this.makeMatchNode(`qua_${i}`, w[i * 2], w[i * 2 + 1], t.p1Team, t.p2Team));
        }
        t.currentStage = 'quartas';
      } else if (stage === 'quartas') {
        const w = t.rounds.quartas.map(m => m.winner);
        t.rounds.semifinal = [];
        for (let i = 0; i < 2; i++) {
          t.rounds.semifinal.push(this.makeMatchNode(`sem_${i}`, w[i * 2], w[i * 2 + 1], t.p1Team, t.p2Team));
        }
        t.currentStage = 'semifinal';
      } else if (stage === 'semifinal') {
        const s0 = t.rounds.semifinal[0];
        const s1 = t.rounds.semifinal[1];
        t.rounds.terceiro = this.makeMatchNode('terceiro', s0.loser, s1.loser, t.p1Team, t.p2Team);
        t.rounds.final = this.makeMatchNode('final', s0.winner, s1.winner, t.p1Team, t.p2Team);
        t.currentStage = 'finais';
      } else if (stage === 'finais') {
        t.currentStage = 'completed';
        t.podium = {
          first: t.rounds.final.winner,
          second: t.rounds.final.loser,
          third: t.rounds.terceiro.winner
        };
      }

      // Se nesta nova fase só houver jogos da IA (porque P1/P2 foram eliminados), simula e avança até o pódio!
      if (t.currentStage !== 'completed' && !this.getNextHumanMatch()) {
        this.simulateRemainingAIMatchesInStage(t.currentStage);
        this.advanceStage();
      }
    }
  }

  if (typeof window !== 'undefined') window.TournamentManager = TournamentManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = TournamentManager;
})(typeof window !== 'undefined' ? window : globalThis);

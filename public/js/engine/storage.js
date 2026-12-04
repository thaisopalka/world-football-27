// SOCCER STARS 2027 - Perfis, Economia de Cards, Mercado (Comprar/Vender/Trocar), Suspensões e Resultados Salvos

(function (globalScope) {
  const STORAGE_KEY = 'soccer_stars_2027_profiles_v1';

  class ProfileManager {
    constructor(teamsDb = null, marketDb = null) {
      this.teamsDb = teamsDb || (typeof TEAMS_DATABASE !== 'undefined' ? TEAMS_DATABASE : globalScope.TEAMS_DATABASE);
      this.marketDb = marketDb || (typeof MARKET_PLAYERS !== 'undefined' ? MARKET_PLAYERS : globalScope.MARKET_PLAYERS) || [];

      this.data = this.load() || this.createDefaultData();
    }

    createDefaultData() {
      return {
        p1: {
          name: 'Craque P1',
          avatar: '⚽',
          cards: 15,
          wins: 0,
          draws: 0,
          losses: 0,
          goals: 0,
          trophies: [],
          medals: { gold: 0, silver: 0, bronze: 0 },
          squadExtras: [], // Jogadores comprados no Mercado
          activeTeam: 'flamengo'
        },
        p2: {
          name: 'Craque P2',
          avatar: '🔥',
          cards: 15,
          wins: 0,
          draws: 0,
          losses: 0,
          goals: 0,
          trophies: [],
          medals: { gold: 0, silver: 0, bronze: 0 },
          squadExtras: [],
          activeTeam: 'realmadrid'
        },
        suspensions: {}, // { 'flamengo:Pedro': 1 }
        matchHistory: [] // Últimas 20 partidas salvas
      };
    }

    load() {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) return JSON.parse(raw);
        }
      } catch (e) { /* fallback memória */ }
      return null;
    }

    save() {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        }
      } catch (e) { /* ignora */ }
    }

    getProfile(slot = 'p1') {
      return this.data[slot] || this.data.p1;
    }

    setPlayerName(slot, name) {
      const p = this.getProfile(slot);
      p.name = (name || '').trim().slice(0, 18) || (slot === 'p1' ? 'Craque P1' : 'Craque P2');
      this.save();
      return p;
    }

    // Registra resultado de uma partida e concede CARDS por vitórias e gols!
    recordMatchResult({ homeName, awayName, homeTeam, awayTeam, scoreA, scoreB, mode = '1P', tournamentName = null }) {
      const p1 = this.data.p1;
      const p2 = this.data.p2;

      let p1CardsEarned = scoreA * 2;
      let p2CardsEarned = scoreB * 2;

      p1.goals += scoreA;
      if (scoreA > scoreB) {
        p1.wins += 1;
        p1CardsEarned += 10; // Vitória ganha 10 cards!
      } else if (scoreA === scoreB) {
        p1.draws += 1;
        p1CardsEarned += 4;
      } else {
        p1.losses += 1;
        p1CardsEarned += 2;
      }
      p1.cards += p1CardsEarned;

      if (mode === '2P') {
        p2.goals += scoreB;
        if (scoreB > scoreA) {
          p2.wins += 1;
          p2CardsEarned += 10;
        } else if (scoreB === scoreA) {
          p2.draws += 1;
          p2CardsEarned += 4;
        } else {
          p2.losses += 1;
          p2CardsEarned += 2;
        }
        p2.cards += p2CardsEarned;
      }

      this.data.matchHistory.unshift({
        date: new Date().toLocaleString('pt-BR'),
        homeName,
        awayName,
        homeTeam,
        awayTeam,
        scoreA,
        scoreB,
        mode,
        tournamentName,
        p1CardsEarned
      });
      if (this.data.matchHistory.length > 25) this.data.matchHistory.pop();

      this.save();
      return { p1CardsEarned, p2CardsEarned };
    }

    // Premiação de Torneio: Taças, Medalhas e Cards para 1º, 2º e 3º lugar!
    awardTournamentPodium(slot, place, leagueName, trophyTitle) {
      const p = this.getProfile(slot);
      let cardsBonus = 0;
      if (place === 1) {
        p.medals.gold += 1;
        p.trophies.unshift({ title: trophyTitle || `Campeão ${leagueName}`, league: leagueName, date: new Date().toLocaleDateString('pt-BR') });
        cardsBonus = 50;
      } else if (place === 2) {
        p.medals.silver += 1;
        cardsBonus = 25;
      } else if (place === 3) {
        p.medals.bronze += 1;
        cardsBonus = 15;
      }
      p.cards += cardsBonus;
      this.save();
      return cardsBonus;
    }

    // ====================================================
    // MERCADO DE TRANSFERÊNCIAS (COMPRAR / VENDER / TROCAR)
    // ====================================================
    buyPlayer(slot, marketPlayerId) {
      const p = this.getProfile(slot);
      const item = this.marketDb.find(m => m.id === marketPlayerId);
      if (!item) return { ok: false, message: 'Jogador não encontrado no mercado.' };
      if (p.squadExtras.some(e => e.id === item.id)) {
        return { ok: false, message: `${item.name} já está no seu elenco!` };
      }
      if (p.cards < item.cardPrice) {
        return { ok: false, message: `Cards insuficientes! Você tem ${p.cards} e precisa de ${item.cardPrice} Cards.` };
      }

      p.cards -= item.cardPrice;
      p.squadExtras.push({
        id: item.id,
        name: item.name,
        number: Math.floor(70 + Math.random() * 29),
        role: item.role,
        speed: item.speed,
        shooting: item.shooting,
        ovr: item.ovr,
        sellCards: item.sellCards,
        isStar: true,
        dance: item.dance || 'samba'
      });
      this.save();
      return { ok: true, player: item, remainingCards: p.cards };
    }

    sellPlayer(slot, playerId) {
      const p = this.getProfile(slot);
      const idx = p.squadExtras.findIndex(e => e.id === playerId);
      if (idx === -1) return { ok: false, message: 'Jogador não encontrado no seu elenco comprado.' };

      const [sold] = p.squadExtras.splice(idx, 1);
      const refund = sold.sellCards || 5;
      p.cards += refund;
      this.save();
      return { ok: true, sold, gainedCards: refund, totalCards: p.cards };
    }

    // Troca um jogador comprado pelo titular da mesma função (ou atacante) no time escolhido
    swapIntoTeamRoster(slot, boughtPlayerId, teamKey, starterIndex = 6) {
      const p = this.getProfile(slot);
      const bought = p.squadExtras.find(e => e.id === boughtPlayerId);
      const team = this.teamsDb ? this.teamsDb[teamKey] : null;
      if (!bought || !team || !team.roster[starterIndex]) {
        return { ok: false, message: 'Não foi possível escalar o jogador.' };
      }
      const oldStarter = team.roster[starterIndex];
      team.roster[starterIndex] = {
        ...oldStarter,
        name: bought.name,
        number: bought.number,
        speed: bought.speed,
        shooting: bought.shooting,
        isStar: true,
        dance: bought.dance || 'samba'
      };
      this.save();
      return { ok: true, replaced: oldStarter.name, added: bought.name };
    }

    // ====================================================
    // SUSPENSÕES POR CARTÃO VERMELHO (1 RODADA FORA)
    // ====================================================
    addSuspension(teamKey, playerName) {
      const key = `${teamKey}:${playerName}`;
      this.data.suspensions[key] = 1; // 1 rodada suspenso!
      this.save();
    }

    isSuspended(teamKey, playerName) {
      const key = `${teamKey}:${playerName}`;
      return (this.data.suspensions[key] || 0) > 0;
    }

    consumeSuspensionsForTeam(teamKey) {
      const cleared = [];
      for (const key of Object.keys(this.data.suspensions)) {
        if (key.startsWith(teamKey + ':')) {
          this.data.suspensions[key] -= 1;
          if (this.data.suspensions[key] <= 0) {
            delete this.data.suspensions[key];
            cleared.push(key.split(':')[1]);
          }
        }
      }
      this.save();
      return cleared;
    }
  }

  if (typeof window !== 'undefined') window.ProfileManager = ProfileManager;
  if (typeof module !== 'undefined' && module.exports) module.exports = ProfileManager;
})(typeof window !== 'undefined' ? window : globalThis);

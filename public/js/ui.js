// SOCCER STARS 2027 - Interface Interativa do Hub, Torneios, Multiplayer Wi-Fi, Perfil, Mercado de Cards e Substituições

window.UIState = {
  selectedHome: 'flamengo',
  selectedAway: 'realmadrid',
  activeLeague: 'champions',
  activeHubTab: 'leagues',
  tournamentLeague: 'champions',
  tournamentP1Team: 'flamengo',
  tournamentP2Team: 'realmadrid',
  tournamentTwoPlayer: false,
  selectedSubOutIdx: 6,
  customLineups: {},
  lineupSelType: null,
  lineupSelIdx: null
};

const FORMATIONS_2027 = {
  '2-2-2': {
    label: '2-2-2 Equilibrado',
    slots: [
      { role: 'GK', x: -50, z: 0 },
      { role: 'DEF', x: -34, z: -9 },
      { role: 'DEF', x: -34, z: 9 },
      { role: 'MID', x: -20, z: -8 },
      { role: 'MID', x: -18, z: 8 },
      { role: 'ATT', x: -6, z: -10 },
      { role: 'ATT', x: -6, z: 10 }
    ]
  },
  '1-2-3': {
    label: '1-2-3 Super Ataque',
    slots: [
      { role: 'GK', x: -50, z: 0 },
      { role: 'DEF', x: -35, z: 0 },
      { role: 'MID', x: -20, z: -10 },
      { role: 'MID', x: -20, z: 10 },
      { role: 'ATT', x: -8, z: -14 },
      { role: 'ATT', x: -5, z: 0 },
      { role: 'ATT', x: -8, z: 14 }
    ]
  },
  '3-2-1': {
    label: '3-2-1 Defesa Sólida',
    slots: [
      { role: 'GK', x: -50, z: 0 },
      { role: 'DEF', x: -35, z: -13 },
      { role: 'DEF', x: -36, z: 0 },
      { role: 'DEF', x: -35, z: 13 },
      { role: 'MID', x: -20, z: -9 },
      { role: 'MID', x: -20, z: 9 },
      { role: 'ATT', x: -6, z: 0 }
    ]
  },
  '2-3-1': {
    label: '2-3-1 Meio Forte',
    slots: [
      { role: 'GK', x: -50, z: 0 },
      { role: 'DEF', x: -34, z: -9 },
      { role: 'DEF', x: -34, z: 9 },
      { role: 'MID', x: -20, z: -13 },
      { role: 'MID', x: -19, z: 0 },
      { role: 'MID', x: -20, z: 13 },
      { role: 'ATT', x: -6, z: 0 }
    ]
  }
};

window.initSoccerStarsUI = function () {
  refreshProfileUI();
  renderHubTab('leagues');

  // Configura callback quando uma partida termina (para avançar torneio automaticamente)
  window.onMatchFinishedCallback = (result) => {
    const tMgr = window.Game?.tournament;
    if (tMgr && tMgr.activeTournament && result.matchId) {
      const adv = tMgr.submitMatchResult(result.matchId, result.scoreA, result.scoreB, result.penA, result.penB);
      if (adv && tMgr.activeTournament.currentStage === 'completed' && tMgr.activeTournament.podium) {
        const pod = tMgr.activeTournament.podium;
        const p1Team = tMgr.activeTournament.p1Team;
        const p2Team = tMgr.activeTournament.p2Team;
        const prof = window.Game.profiles;

        if (pod.first === p1Team) prof.awardTournamentPodium('p1', 1, tMgr.activeTournament.leagueName, tMgr.activeTournament.trophy);
        else if (pod.second === p1Team) prof.awardTournamentPodium('p1', 2, tMgr.activeTournament.leagueName, tMgr.activeTournament.trophy);
        else if (pod.third === p1Team) prof.awardTournamentPodium('p1', 3, tMgr.activeTournament.leagueName, tMgr.activeTournament.trophy);

        if (p2Team) {
          if (pod.first === p2Team) prof.awardTournamentPodium('p2', 1, tMgr.activeTournament.leagueName, tMgr.activeTournament.trophy);
          else if (pod.second === p2Team) prof.awardTournamentPodium('p2', 2, tMgr.activeTournament.leagueName, tMgr.activeTournament.trophy);
          else if (pod.third === p2Team) prof.awardTournamentPodium('p2', 3, tMgr.activeTournament.leagueName, tMgr.activeTournament.trophy);
        }
        refreshProfileUI();
      }
      if (window.NetworkManager && window.NetworkManager.role === 'host') {
        window.NetworkManager.sendTournamentSync(tMgr.activeTournament);
      }
    }
    refreshProfileUI();
  };

  // Carrega IPs de Wi-Fi para exibir na aba Multiplayer 2 Celulares
  fetch('/api/info')
    .then(r => r.json())
    .then(info => {
      window.ServerInfo = info;
      const box = document.getElementById('wifi-urls-box');
      if (box && info.wifiUrls) {
        box.innerHTML = info.wifiUrls.length > 0
          ? info.wifiUrls.map(u => `<div>📱 <strong>${u}</strong></div>`).join('')
          : `<div>🌐 Compartilhe o link atual: <strong>${window.location.origin}</strong></div>`;
      }
    })
    .catch(() => {});

  // Eventos de Rede WebSocket para Sala 2 Players
  if (window.NetworkManager) {
    const net = window.NetworkManager;
    net.on('rooms_list', (list) => renderRoomsList(list));
    net.on('room_created', (d) => {
      updateNetStatus(`✅ Sala #${d.code} criada! Aguardando Player 2 entrar no 2º celular...`);
      renderRoomsList(d.rooms);
    });
    net.on('player_joined', (d) => {
      updateNetStatus(`🔥 ${d.guestInfo.name} entrou na Sala #${d.code}! Pode iniciar o jogo!`);
      if (window.Game?.profiles) {
        window.Game.profiles.setPlayerName('p2', d.guestInfo.name);
      }
      window.UIState.selectedAway = d.guestInfo.team || 'realmadrid';
      window.UIState.tournamentP2Team = d.guestInfo.team || 'realmadrid';
      window.UIState.tournamentTwoPlayer = true;
    });
    net.on('room_joined', (d) => {
      updateNetStatus(`🎮 Conectado na Sala #${d.code} contra ${d.hostInfo.name}! Aguardando Player 1 iniciar...`);
    });
    net.on('tournament_sync', (tData) => {
      if (window.Game?.tournament) {
        window.Game.tournament.activeTournament = tData;
        if (window.UIState.activeHubTab === 'tournament') renderTournamentTab();
      }
    });
    net.on('error', (err) => updateNetStatus(`⚠️ ${err.message}`));
  }
};

function updateNetStatus(text) {
  const el = document.getElementById('net-status-label');
  if (el) el.textContent = text;
}

window.refreshProfileUI = function () {
  const prof = window.Game?.profiles;
  if (!prof) return;
  const p1 = prof.getProfile('p1');
  const badge = document.getElementById('hud-cards-count');
  const homeCards = document.getElementById('home-cards-count');
  const homeName = document.getElementById('home-player-name');
  if (badge) badge.textContent = p1.cards;
  if (homeCards) homeCards.textContent = p1.cards;
  if (homeName && document.activeElement !== homeName) homeName.value = p1.name;
};

window.openFromHome = function (tab = 'leagues') {
  document.getElementById('start-screen').style.display = 'none';
  window.openHubModal(tab);
};

window.goToHomeScreen = function () {
  document.getElementById('pause-modal').style.display = 'none';
  document.getElementById('hub-modal').style.display = 'none';
  document.getElementById('fulltime-modal').style.display = 'none';
  document.getElementById('subs-modal').style.display = 'none';
  if (window.Game?.match) window.Game.match.isPaused = true;
  refreshProfileUI();
  document.getElementById('start-screen').style.display = 'flex';
};

window.openHubModal = function (tab = 'leagues') {
  if (window.Game && window.Game.match) {
    window.Game.match.isPaused = true;
  }
  const refPop = document.getElementById('referee-card-popup');
  const evtBan = document.getElementById('match-event-banner');
  if (refPop) refPop.classList.remove('show');
  if (evtBan) evtBan.classList.remove('show');

  document.getElementById('hub-modal').style.display = 'flex';
  renderHubTab(tab);
};

window.closeAllHubModals = function (resumeMatch = true) {
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('hub-modal').style.display = 'none';
  document.getElementById('subs-modal').style.display = 'none';
  document.getElementById('help-modal').style.display = 'none';
  document.getElementById('pause-modal').style.display = 'none';
  if (resumeMatch && window.Game && window.Game.match && !window.Game.match.penaltyMode && !window.Game.match.isMatchOver) {
    window.Game.match.isPaused = false;
  }
};

window.renderHubTab = function (tab) {
  window.UIState.activeHubTab = tab;
  ['leagues', 'lineup', 'tournament', 'multiplayer', 'market', 'trophies'].forEach(t => {
    const btn = document.getElementById('hub-tab-btn-' + t);
    if (btn) btn.className = t === tab ? 'hub-tab-btn active' : 'hub-tab-btn';
  });

  if (tab === 'leagues') renderLeaguesTab();
  else if (tab === 'lineup') renderLineupTab();
  else if (tab === 'tournament') renderTournamentTab();
  else if (tab === 'multiplayer') renderMultiplayerTab();
  else if (tab === 'market') renderMarketTab();
  else if (tab === 'trophies') renderTrophiesTab();
};

function renderLeaguesTab() {
  const container = document.getElementById('hub-body-content');
  const leagues = window.LEAGUES_DATABASE;
  const activeLg = leagues[window.UIState.activeLeague] || leagues.champions;
  const teams = window.getTeamsByLeague(window.UIState.activeLeague);

  let leaguePills = '';
  for (const lid in leagues) {
    const lg = leagues[lid];
    const active = window.UIState.activeLeague === lid ? 'active' : '';
    leaguePills += `<button class="league-pill ${active}" onclick="selectLeagueInHub('${lid}')">${lg.icon} ${lg.name}</button>`;
  }

  let teamCards = '';
  teams.forEach(t => {
    const isH = window.UIState.selectedHome === t.id;
    const isA = window.UIState.selectedAway === t.id;
    const hex = '#' + t.colors.primary.toString(16).padStart(6, '0');
    teamCards += `
      <div class="team-card ${isH ? 'selected-home' : isA ? 'selected-away' : ''}" style="border-top: 4px solid ${hex};">
        <div class="team-card-top">
          <span class="team-card-flag">${t.flag}</span>
          <span class="team-card-stars">${'⭐'.repeat(Math.round(t.stars))}</span>
        </div>
        <div class="team-card-name">${t.name}</div>
        <div class="team-card-league">📅 Calendário 2026/2027:</div>
        <div class="calendar-mini">${t.calendar2627.slice(0, 2).join('<br>')}</div>
        <div class="team-card-actions">
          <button class="btn-select-side btn-select-home" onclick="selectMatchSide('${t.id}','home')">${isH ? '✓ PLAYER 1' : 'PLAYER 1'}</button>
          <button class="btn-select-side btn-select-away" onclick="selectMatchSide('${t.id}','away')">${isA ? '✓ RIVAL' : 'RIVAL'}</button>
        </div>
      </div>
    `;
  });

  const hName = window.TEAMS_DATABASE[window.UIState.selectedHome]?.name || '';
  const aName = window.TEAMS_DATABASE[window.UIState.selectedAway]?.name || '';

  container.innerHTML = `
    <div class="league-section-label">1. ESCOLHA O CAMPEONATO (TEMPORADA 2026/2027):</div>
    <div class="league-pills-bar">${leaguePills}</div>
    <div class="teams-grid">${teamCards}</div>
    <div class="hub-action-footer">
      <div class="current-matchup"><strong>${activeLg.icon} ${activeLg.name}</strong> • ${hName} 🆚 ${aName}</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn-collect" style="background:linear-gradient(135deg,#38bdf8,#0284c7);" onclick="renderHubTab('lineup')">📋 ESCALAÇÃO</button>
        <button class="btn-collect" onclick="startQuickMatch(false)">⚽ JOGAR PARTIDA</button>
        <button class="btn-collect" style="background:linear-gradient(135deg,#f59e0b,#d97706);" onclick="startLeagueTournamentDirect()">🏆 TORNEIO DESTA LIGA</button>
      </div>
    </div>
  `;
}

window.selectLeagueInHub = function (leagueId) {
  window.UIState.activeLeague = leagueId;
  window.UIState.tournamentLeague = leagueId;
  const leagueTeams = window.getTeamsByLeague(leagueId);
  if (leagueTeams.length >= 2) {
    window.UIState.selectedHome = leagueTeams[0].id;
    window.UIState.selectedAway = leagueTeams[1].id;
    window.UIState.tournamentP1Team = leagueTeams[0].id;
    window.UIState.tournamentP2Team = leagueTeams[1].id;
  }
  renderHubTab('leagues');
};

window.startLeagueTournamentDirect = function () {
  window.UIState.tournamentLeague = window.UIState.activeLeague;
  window.UIState.tournamentP1Team = window.UIState.selectedHome;
  window.createAndShowTournament();
  renderHubTab('tournament');
};

window.selectMatchSide = function (teamId, side) {
  if (side === 'home') {
    window.UIState.selectedHome = teamId;
    if (window.UIState.selectedAway === teamId) {
      window.UIState.selectedAway = teamId === 'flamengo' ? 'realmadrid' : 'flamengo';
    }
  } else {
    window.UIState.selectedAway = teamId;
    if (window.UIState.selectedHome === teamId) {
      window.UIState.selectedHome = teamId === 'realmadrid' ? 'flamengo' : 'realmadrid';
    }
  }
  renderLeaguesTab();
};

window.startQuickMatch = function (isKnockout = false) {
  const isTwoP = !!(window.NetworkManager && window.NetworkManager.role === 'host' && window.NetworkManager.peerInfo);
  window.closeAllHubModals();
  const customLineup = window.getOrInitLineup(window.UIState.selectedHome);
  window.Game.match.loadTeams(window.UIState.selectedHome, window.UIState.selectedAway, {
    isTwoPlayer: isTwoP,
    isKnockout,
    customLineup
  });
  if (isTwoP && window.NetworkManager) {
    window.NetworkManager.sendMatchStart(window.UIState.selectedHome, window.UIState.selectedAway, isKnockout);
  }
};

// ====================================================
// ABA ESCALAÇÃO PRÉ-JOGO (TITULARES, RESERVAS E FORMAÇÃO)
// ====================================================
window.getOrInitLineup = function (teamId) {
  if (!window.UIState.customLineups[teamId]) {
    const base = window.TEAMS_DATABASE[teamId] || window.TEAMS_DATABASE.flamengo;
    window.UIState.customLineups[teamId] = {
      formation: '2-2-2',
      roster: base.roster.map(r => ({ ...r })),
      subs: (base.subs || []).map(s => ({ ...s }))
    };
  }
  return window.UIState.customLineups[teamId];
};

window.setLineupFormation = function (formKey) {
  const teamId = window.UIState.selectedHome;
  const lineup = window.getOrInitLineup(teamId);
  const f = FORMATIONS_2027[formKey];
  if (!f) return;
  lineup.formation = formKey;
  lineup.roster.forEach((pl, idx) => {
    const slot = f.slots[idx];
    if (slot) {
      pl.role = slot.role;
      pl.x = slot.x;
      pl.z = slot.z;
    }
  });
  window.UIState.lineupSelType = null;
  window.UIState.lineupSelIdx = null;
  renderLineupTab();
};

window.resetPreMatchLineup = function () {
  delete window.UIState.customLineups[window.UIState.selectedHome];
  window.UIState.lineupSelType = null;
  window.UIState.lineupSelIdx = null;
  renderLineupTab();
};

window.clickLineupSlot = function (type, idx) {
  const teamId = window.UIState.selectedHome;
  const lineup = window.getOrInitLineup(teamId);
  const selT = window.UIState.lineupSelType;
  const selI = window.UIState.lineupSelIdx;

  if (selT === null) {
    window.UIState.lineupSelType = type;
    window.UIState.lineupSelIdx = idx;
    renderLineupTab();
    return;
  }

  if (selT === type && selI === idx) {
    window.UIState.lineupSelType = null;
    window.UIState.lineupSelIdx = null;
    renderLineupTab();
    return;
  }

  if (selT === 'starter' && type === 'starter') {
    if (selI === 0 || idx === 0) {
      alert('O goleiro permanece na meta (posição GK). Troque jogadores de linha entre si ou com os reservas!');
    } else {
      const a = lineup.roster[selI];
      const b = lineup.roster[idx];
      const posA = { role: a.role, x: a.x, z: a.z };
      const posB = { role: b.role, x: b.x, z: b.z };
      lineup.roster[selI] = { ...b, role: posA.role, x: posA.x, z: posA.z };
      lineup.roster[idx] = { ...a, role: posB.role, x: posB.x, z: posB.z };
    }
  } else if (selT !== type) {
    const sIdx = selT === 'starter' ? selI : idx;
    const bIdx = selT === 'bench' ? selI : idx;
    if (sIdx === 0) {
      alert('Escolha um jogador de linha (DEF, MID ou ATT) para trocar com o reserva!');
    } else {
      const starter = lineup.roster[sIdx];
      const sub = lineup.subs[bIdx];
      lineup.roster[sIdx] = {
        ...starter,
        name: sub.name,
        number: sub.number,
        speed: sub.speed || 86,
        shooting: sub.shooting || 84,
        dance: sub.dance || starter.dance || 'samba'
      };
      lineup.subs[bIdx] = {
        name: starter.name,
        number: starter.number,
        role: starter.role,
        speed: starter.speed || 85,
        shooting: starter.shooting || 82,
        dance: starter.dance || 'samba'
      };
    }
  }

  window.UIState.lineupSelType = null;
  window.UIState.lineupSelIdx = null;
  renderLineupTab();
};

function renderLineupTab() {
  const container = document.getElementById('hub-body-content');
  const teamId = window.UIState.selectedHome;
  const team = window.TEAMS_DATABASE[teamId] || window.TEAMS_DATABASE.flamengo;
  const awayTeam = window.TEAMS_DATABASE[window.UIState.selectedAway] || window.TEAMS_DATABASE.realmadrid;
  const lineup = window.getOrInitLineup(teamId);
  const selT = window.UIState.lineupSelType;
  const selI = window.UIState.lineupSelIdx;

  const formPills = Object.keys(FORMATIONS_2027).map(k => {
    const active = lineup.formation === k ? 'active' : '';
    return `<button class="league-pill ${active}" onclick="setLineupFormation('${k}')">${FORMATIONS_2027[k].label}</button>`;
  }).join('');

  const startersHtml = lineup.roster.map((pl, idx) => {
    const isSel = selT === 'starter' && selI === idx;
    const starBadge = pl.isStar ? '⭐' : '';
    return `<button class="sub-item ${isSel ? 'selected' : ''}" onclick="clickLineupSlot('starter', ${idx})">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span><strong>${pl.role}</strong> • #${pl.number} ${pl.name} ${starBadge}</span>
        <span style="font-size:0.74rem; color:#94a3b8;">VEL ${pl.speed} | CHU ${pl.shooting}</span>
      </div>
    </button>`;
  }).join('');

  const benchHtml = lineup.subs.map((b, bIdx) => {
    const isSel = selT === 'bench' && selI === bIdx;
    return `<button class="sub-item ${isSel ? 'selected' : 'bench'}" onclick="clickLineupSlot('bench', ${bIdx})">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span>🔄 #${b.number} ${b.name} (${b.role})</span>
        <span style="font-size:0.74rem; color:#fde68a;">VEL ${b.speed || 85} | CHU ${b.shooting || 82}</span>
      </div>
    </button>`;
  }).join('');

  container.innerHTML = `
    <div class="league-section-label">📋 ESCALAÇÃO DE ${team.flag} ${team.name.toUpperCase()} — TOQUE EM 2 JOGADORES PARA TROCAR POSIÇÃO OU COLOCAR RESERVA!</div>
    <div class="league-pills-bar">${formPills}</div>
    <div style="padding:12px 18px; overflow-y:auto; flex:1;">
      <div class="subs-cols">
        <div>
          <strong style="color:#00ff88;">⚽ TITULARES EM CAMPO (7):</strong>
          <div class="subs-list" style="max-height:none;">${startersHtml}</div>
        </div>
        <div>
          <strong style="color:#facc15;">🪑 BANCO DE RESERVAS (${lineup.subs.length}):</strong>
          <div class="subs-list" style="max-height:none;">${benchHtml}</div>
          <p style="font-size:0.74rem; color:#94a3b8; margin-top:8px;">💡 Dica: Você também pode comprar craques na aba <strong>Perfil & Mercado</strong> para colocar no time!</p>
        </div>
      </div>
    </div>
    <div class="hub-action-footer">
      <div class="current-matchup">${team.flag} ${team.shortName} (${lineup.formation}) 🆚 ${awayTeam.flag} ${awayTeam.shortName}</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="league-pill" onclick="resetPreMatchLineup()">↺ Restaurar Padrão</button>
        <button class="btn-collect" onclick="startQuickMatch(false)">⚽ JOGAR COM ESTA ESCALAÇÃO</button>
      </div>
    </div>
  `;
}

// ====================================================
// ABA TORNEIOS (1P ou 2P NO MESMO TORNEIO + IA + MATA-MATA + PÓDIO)
// ====================================================
function renderTournamentTab() {
  const container = document.getElementById('hub-body-content');
  const tMgr = window.Game.tournament;
  const t = tMgr.activeTournament;

  if (!t) {
    const leagues = window.LEAGUES_DATABASE;
    const allTeams = Object.values(window.TEAMS_DATABASE);
    let leagueOptions = '';
    for (const lid in leagues) {
      const sel = window.UIState.tournamentLeague === lid ? 'selected' : '';
      leagueOptions += `<option value="${lid}" ${sel}>${leagues[lid].icon} ${leagues[lid].name} (2026/2027)</option>`;
    }
    const teamOptions = (selected) => allTeams.map(tm =>
      `<option value="${tm.id}" ${tm.id === selected ? 'selected' : ''}>${tm.flag} ${tm.name}</option>`
    ).join('');

    container.innerHTML = `
      <div class="tournament-setup-box">
        <h3>🏆 CRIAR NOVO TORNEIO MATA-MATA (16 TIMES)</h3>
        <p style="color:#cbd5e1; font-size:0.88rem; margin-bottom:14px;">
          Oitavas de Final ➔ Quartas ➔ Semifinal ➔ 3º Lugar & Final! Empates vão para os Pênaltis!
          A Inteligência Artificial controla os outros clubes para criar disputas reais!
        </p>
        <div class="form-grid">
          <label>Campeonato / Copa:
            <select id="tourn-league-sel" onchange="window.UIState.tournamentLeague=this.value">${leagueOptions}</select>
          </label>
          <label>Modo de Jogadores:
            <select id="tourn-players-sel" onchange="window.UIState.tournamentTwoPlayer=(this.value==='2p'); renderTournamentTab();">
              <option value="1p" ${!window.UIState.tournamentTwoPlayer ? 'selected' : ''}>1 Player + 15 Times da IA</option>
              <option value="2p" ${window.UIState.tournamentTwoPlayer ? 'selected' : ''}>2 Players (Mesmo Torneio) + 14 Times da IA</option>
            </select>
          </label>
          <label>Time do Player 1:
            <select id="tourn-p1-sel" onchange="window.UIState.tournamentP1Team=this.value">${teamOptions(window.UIState.tournamentP1Team)}</select>
          </label>
          ${window.UIState.tournamentTwoPlayer ? `
          <label>Time do Player 2:
            <select id="tourn-p2-sel" onchange="window.UIState.tournamentP2Team=this.value">${teamOptions(window.UIState.tournamentP2Team)}</select>
          </label>` : ''}
        </div>
        <div style="margin-top:18px; text-align:right;">
          <button class="btn-collect" onclick="createAndShowTournament()">🚀 GERAR CHAVEAMENTO DAS OITAVAS</button>
        </div>
      </div>
    `;
    return;
  }

  // Exibe Pódio se o torneio terminou!
  if (t.currentStage === 'completed' && t.podium) {
    const db = window.TEAMS_DATABASE;
    const f = db[t.podium.first];
    const s = db[t.podium.second];
    const th = db[t.podium.third];
    container.innerHTML = `
      <div class="podium-box">
        <h2>${t.trophy} — PÓDIO FINAL (${t.season})</h2>
        <div class="podium-grid">
          <div class="podium-place silver">
            <div style="font-size:2.4rem;">🥈</div>
            <div><strong>2º LUGAR</strong></div>
            <div>${s?.flag || ''} ${s?.name || t.podium.second}</div>
            <div class="reward-tag">+25 Cards</div>
          </div>
          <div class="podium-place gold">
            <div style="font-size:3.2rem;">🏆🥇</div>
            <div><strong>1º LUGAR CAMPEÃO!</strong></div>
            <div style="font-size:1.15rem;">${f?.flag || ''} ${f?.name || t.podium.first}</div>
            <div class="reward-tag">+50 Cards + Taça</div>
          </div>
          <div class="podium-place bronze">
            <div style="font-size:2.4rem;">🥉</div>
            <div><strong>3º LUGAR</strong></div>
            <div>${th?.flag || ''} ${th?.name || t.podium.third}</div>
            <div class="reward-tag">+15 Cards</div>
          </div>
        </div>
        <button class="btn-collect" style="margin-top:18px;" onclick="window.Game.tournament.activeTournament=null; renderTournamentTab();">🔁 NOVO TORNEIO</button>
      </div>
    `;
    return;
  }

  const nextMatch = tMgr.getNextHumanMatch();
  const stageLabels = { oitavas: 'OITAVAS DE FINAL', quartas: 'QUARTAS DE FINAL', semifinal: 'SEMIFINAL', finais: 'FINAL & 3º LUGAR' };
  const renderRoundList = (list, title) => {
    if (!list || list.length === 0) return '';
    return `
      <div class="bracket-col">
        <div class="bracket-col-title">${title}</div>
        ${list.map(m => {
          const tA = window.TEAMS_DATABASE[m.teamA];
          const tB = window.TEAMS_DATABASE[m.teamB];
          const tagA = m.controllerA !== 'ai' ? `<span class="human-tag">${m.controllerA.toUpperCase()}</span>` : '';
          const tagB = m.controllerB !== 'ai' ? `<span class="human-tag">${m.controllerB.toUpperCase()}</span>` : '';
          const scoreTxt = m.played ? `${m.scoreA} x ${m.scoreB}${m.penA !== null ? ` (${m.penA}-${m.penB})` : ''}` : 'vs';
          return `<div class="bracket-match ${nextMatch && nextMatch.id === m.id ? 'highlight' : ''}">
            <span>${tA?.shortName || m.teamA}${tagA}</span>
            <strong>${scoreTxt}</strong>
            <span>${tB?.shortName || m.teamB}${tagB}</span>
          </div>`;
        }).join('')}
      </div>
    `;
  };

  const finalList = [];
  if (t.rounds.terceiro) finalList.push(t.rounds.terceiro);
  if (t.rounds.final) finalList.push(t.rounds.final);

  const nA = nextMatch ? window.TEAMS_DATABASE[nextMatch.teamA] : null;
  const nB = nextMatch ? window.TEAMS_DATABASE[nextMatch.teamB] : null;

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <div><strong>${t.leagueName}</strong> • <span style="color:#00ff88;">${stageLabels[t.currentStage]}</span></div>
      <button class="league-pill" onclick="window.Game.tournament.activeTournament=null; renderTournamentTab();">🗑️ Novo Torneio</button>
    </div>
    <div class="bracket-grid">
      ${renderRoundList(t.rounds.oitavas, 'Oitavas')}
      ${renderRoundList(t.rounds.quartas, 'Quartas')}
      ${renderRoundList(t.rounds.semifinal, 'Semifinal')}
      ${renderRoundList(finalList, 'Final / 3º')}
    </div>
    ${nextMatch ? `
    <div class="hub-action-footer">
      <div>PRÓXIMO JOGO: <strong>${nA?.flag} ${nA?.name} (${nextMatch.controllerA.toUpperCase()})</strong> 🆚 <strong>${nB?.flag} ${nB?.name} (${nextMatch.controllerB.toUpperCase()})</strong></div>
      <button class="btn-collect" onclick="playNextTournamentMatch()">⚽ ENTRAR EM CAMPO!</button>
    </div>` : ''}
  `;
}

window.createAndShowTournament = function () {
  const prof = window.Game.profiles;
  const t = window.Game.tournament.createTournament({
    leagueId: window.UIState.tournamentLeague,
    p1Team: window.UIState.tournamentP1Team,
    p2Team: window.UIState.tournamentTwoPlayer ? window.UIState.tournamentP2Team : null,
    p1Name: prof.getProfile('p1').name,
    p2Name: prof.getProfile('p2').name
  });
  if (window.NetworkManager && window.NetworkManager.role === 'host') {
    window.NetworkManager.sendTournamentSync(t);
  }
  renderTournamentTab();
};

window.playNextTournamentMatch = function () {
  const m = window.Game.tournament.getNextHumanMatch();
  if (!m) return;
  const isTwoP = m.controllerA !== 'ai' && m.controllerB !== 'ai';
  window.closeAllHubModals();
  window.Game.match.loadTeams(m.teamA, m.teamB, {
    isTwoPlayer: isTwoP,
    isKnockout: true,
    tournamentMatchId: m.id
  });
  if (isTwoP && window.NetworkManager && window.NetworkManager.role === 'host') {
    window.NetworkManager.sendMatchStart(m.teamA, m.teamB, true);
  }
};

// ====================================================
// ABA MULTIPLAYER 2 CELULARES ANDROID (WI-FI & ONLINE)
// ====================================================
function renderMultiplayerTab() {
  const container = document.getElementById('hub-body-content');
  const prof = window.Game.profiles;
  const p1 = prof.getProfile('p1');
  const p2 = prof.getProfile('p2');
  const net = window.NetworkManager;
  const allTeams = Object.values(window.TEAMS_DATABASE);
  const teamOpts = (sel) => allTeams.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.flag} ${t.name}</option>`).join('');

  const wifiHtml = window.ServerInfo?.wifiUrls?.length
    ? window.ServerInfo.wifiUrls.map(u => `<div>📲 Celular 2 abre no navegador: <strong>${u}</strong></div>`).join('')
    : `<div>🌐 Abra nos 2 celulares: <strong>${window.location.origin}</strong></div>`;

  container.innerHTML = `
    <div class="multiplayer-panel">
      <div class="wifi-banner">
        <div style="font-weight:900; color:#00ff88; margin-bottom:6px;">📡 COMO JOGAR EM 2 CELULARES ANDROID NO MESMO WI-FI:</div>
        <div id="wifi-urls-box">${wifiHtml}</div>
        <div id="net-status-label" style="margin-top:8px; color:#facc15; font-weight:800;">
          ${net.roomCode ? `Conectado na Sala #${net.roomCode} (${net.role === 'host' ? 'PLAYER 1' : 'PLAYER 2'})` : 'Escolha Player 1 (Criar Sala) ou Player 2 (Entrar na Sala)'}
        </div>
      </div>

      <div class="mp-cols">
        <div class="mp-card">
          <h4>👑 PLAYER 1 (CRIAR SALA)</h4>
          <label>Seu Nome: <input id="mp-p1-name" value="${p1.name}"></label>
          <label>Seu Time: <select id="mp-p1-team">${teamOpts(window.UIState.selectedHome)}</select></label>
          <label>Código da Sala: <input id="mp-create-code" value="2027" maxlength="6"></label>
          <button class="btn-collect" onclick="createWifiRoom()">📡 CRIAR SALA</button>
          ${net.role === 'host' && net.peerInfo ? `<button class="btn-collect" style="margin-top:8px; background:linear-gradient(135deg,#f59e0b,#ef4444);" onclick="startQuickMatch(false)">⚽ COMEÇAR P1 vs P2!</button>` : ''}
        </div>

        <div class="mp-card">
          <h4>🔥 PLAYER 2 (ENTRAR NA SALA)</h4>
          <label>Seu Nome: <input id="mp-p2-name" value="${p2.name}"></label>
          <label>Seu Time: <select id="mp-p2-team">${teamOpts(window.UIState.selectedAway)}</select></label>
          <label>Código da Sala: <input id="mp-join-code" value="2027" maxlength="6"></label>
          <button class="btn-collect" style="background:linear-gradient(135deg,#3b82f6,#1d4ed8);" onclick="joinWifiRoom()">🔗 ENTRAR NA SALA</button>
          <div id="open-rooms-list" style="margin-top:10px; font-size:0.82rem; color:#cbd5e1;"></div>
        </div>
      </div>

      <div style="margin-top:12px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
        <button class="league-pill" onclick="sendQuickEmote('⚽ GOOOL!')">⚽ GOOOL!</button>
        <button class="league-pill" onclick="sendQuickEmote('🔥 CRAQUE!')">🔥 CRAQUE!</button>
        <button class="league-pill" onclick="sendQuickEmote('💳 CADÊ O CARTÃO?')">💳 CARTÃO!</button>
        <button class="league-pill" onclick="sendQuickEmote('👏 JOGÃO!')">👏 JOGÃO!</button>
      </div>
    </div>
  `;

  if (net) {
    net.connect();
    net.listRooms();
  }
}

function renderRoomsList(list) {
  const el = document.getElementById('open-rooms-list');
  if (!el) return;
  if (!list || list.length === 0) {
    el.innerHTML = 'Nenhuma sala aberta ainda.';
    return;
  }
  el.innerHTML = '<strong>Salas no Wi-Fi:</strong><br>' + list.map(r =>
    `<div style="margin-top:4px;">Sala <strong>#${r.code}</strong> (${r.hostName}) <button class="league-pill" onclick="document.getElementById('mp-join-code').value='${r.code}'; joinWifiRoom();">Entrar</button></div>`
  ).join('');
}

window.createWifiRoom = function () {
  const name = document.getElementById('mp-p1-name').value;
  const team = document.getElementById('mp-p1-team').value;
  const code = document.getElementById('mp-create-code').value || '2027';
  window.Game.profiles.setPlayerName('p1', name);
  window.UIState.selectedHome = team;
  window.NetworkManager.createRoom({ code, name, team });
};

window.joinWifiRoom = function () {
  const name = document.getElementById('mp-p2-name').value;
  const team = document.getElementById('mp-p2-team').value;
  const code = document.getElementById('mp-join-code').value || '2027';
  window.Game.profiles.setPlayerName('p2', name);
  window.UIState.selectedAway = team;
  window.NetworkManager.joinRoom({ code, name, team });
};

window.sendQuickEmote = function (emote) {
  const pName = window.Game.profiles.getProfile(window.NetworkManager?.role === 'guest' ? 'p2' : 'p1').name;
  window.NetworkManager?.sendEmote(pName, emote);
  window.Game.match.showEventBanner(`${pName}: ${emote}`, 2.0);
};

// ====================================================
// ABA PERFIL, CARDS E MERCADO (COMPRAR / VENDER / TROCAR)
// ====================================================
function renderMarketTab() {
  const container = document.getElementById('hub-body-content');
  const prof = window.Game.profiles;
  const p1 = prof.getProfile('p1');
  const p2 = prof.getProfile('p2');
  const mkt = window.MARKET_PLAYERS;

  const ownedHtml = p1.squadExtras.length === 0
    ? '<span style="color:#94a3b8;">Nenhum craque comprado ainda. Ganhe partidas para juntar Cards!</span>'
    : p1.squadExtras.map(e => `
      <div class="owned-chip">
        <span>⭐ ${e.name} (${e.ovr})</span>
        <button class="btn-mini" onclick="swapMarketPlayer('${e.id}')">🔄 Escalar no ${window.TEAMS_DATABASE[window.UIState.selectedHome].shortName}</button>
        <button class="btn-mini sell" onclick="sellMarketPlayer('${e.id}')">💰 Vender (+${e.sellCards} 🃏)</button>
      </div>
    `).join('');

  const mktCards = mkt.map(m => {
    const owned = p1.squadExtras.some(e => e.id === m.id);
    const canBuy = p1.cards >= m.cardPrice && !owned;
    return `
      <div class="market-card ${owned ? 'owned' : ''}">
        <div class="mkt-top">
          <span class="mkt-ovr">${m.ovr}</span>
          <span>${m.flag} ${m.role}</span>
        </div>
        <div class="mkt-name">${m.name}</div>
        <div class="mkt-tier">${m.tier}</div>
        <div class="mkt-stats">VEL ${m.speed} • CHUTE ${m.shooting}</div>
        <button class="btn-buy-card ${canBuy ? '' : 'disabled'}" onclick="buyMarketPlayer('${m.id}')">
          ${owned ? '✅ NO SEU ELENCO' : `🃏 COMPRAR (${m.cardPrice} CARDS)`}
        </button>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="profile-bar">
      <div>
        <label>Nome Player 1: <input value="${p1.name}" onchange="window.Game.profiles.setPlayerName('p1', this.value)"></label>
        <label style="margin-left:10px;">Nome Player 2: <input value="${p2.name}" onchange="window.Game.profiles.setPlayerName('p2', this.value)"></label>
      </div>
      <div class="cards-wallet">🃏 SALDO: <strong>${p1.cards} CARDS</strong> | 🏆 ${p1.wins}V ${p1.draws}E ${p1.losses}D</div>
    </div>
    <div class="owned-squad-box">
      <strong>🌟 Seus Craques Comprados (Trocar / Vender):</strong>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">${ownedHtml}</div>
    </div>
    <div class="market-grid">${mktCards}</div>
  `;
}

window.buyMarketPlayer = function (id) {
  const res = window.Game.profiles.buyPlayer('p1', id);
  if (!res.ok) alert(res.message);
  refreshProfileUI();
  renderMarketTab();
};

window.sellMarketPlayer = function (id) {
  const res = window.Game.profiles.sellPlayer('p1', id);
  if (res.ok) refreshProfileUI();
  renderMarketTab();
};

window.swapMarketPlayer = function (id) {
  const teamKey = window.UIState.selectedHome;
  const res = window.Game.profiles.swapIntoTeamRoster('p1', id, teamKey, 6);
  if (res.ok) {
    delete window.UIState.customLineups[teamKey];
    alert(`✅ ${res.added} escalado no lugar de ${res.replaced} no ${window.TEAMS_DATABASE[teamKey].name}!`);
  }
};

// ====================================================
// ABA TROFÉUS, MEDALHAS E HISTÓRICO SALVO
// ====================================================
function renderTrophiesTab() {
  const container = document.getElementById('hub-body-content');
  const prof = window.Game.profiles;
  const p1 = prof.getProfile('p1');
  const hist = prof.data.matchHistory;

  const trophiesHtml = p1.trophies.length === 0
    ? '<p style="color:#94a3b8;">Vença um Torneio Mata-Mata para conquistar sua primeira Taça!</p>'
    : p1.trophies.map(tr => `<div class="trophy-item">🏆 <strong>${tr.title}</strong> (${tr.date})</div>`).join('');

  const histHtml = hist.length === 0
    ? '<p style="color:#94a3b8;">Nenhuma partida concluída ainda.</p>'
    : hist.slice(0, 10).map(h => `
      <div class="history-row">
        <span>${h.homeTeam} <strong>${h.scoreA} x ${h.scoreB}</strong> ${h.awayTeam}</span>
        <span>+${h.p1CardsEarned} 🃏 • ${h.date}</span>
      </div>
    `).join('');

  container.innerHTML = `
    <div style="padding:16px 24px; overflow-y:auto; max-height:480px;">
      <h3>🏅 MEDALHAS E TAÇAS DE ${p1.name.toUpperCase()}</h3>
      <div style="display:flex; gap:18px; margin:12px 0; font-size:1.15rem;">
        <span>🥇 Ouro: <strong>${p1.medals.gold}</strong></span>
        <span>🥈 Prata: <strong>${p1.medals.silver}</strong></span>
        <span>🥉 Bronze: <strong>${p1.medals.bronze}</strong></span>
      </div>
      <div class="trophy-shelf">${trophiesHtml}</div>
      <h3 style="margin-top:18px;">📜 RESULTADOS SALVOS</h3>
      <div class="history-list">${histHtml}</div>
    </div>
  `;
}

// ====================================================
// SUBSTITUIÇÕES DURANTE A PARTIDA
// ====================================================
window.openSubsModal = function () {
  const match = window.Game?.match;
  if (!match) return;
  match.isPaused = true;
  const pauseModal = document.getElementById('pause-modal');
  if (pauseModal) pauseModal.style.display = 'none';

  // Garante que haja um titular de linha válido selecionado por padrão
  const curr = match.teamA[window.UIState.selectedSubOutIdx];
  if (!curr || curr.isGoalkeeper || curr.isExpelled) {
    const validIdx = match.teamA.findIndex(pl => !pl.isGoalkeeper && !pl.isExpelled);
    window.UIState.selectedSubOutIdx = validIdx !== -1 ? validIdx : 1;
  }

  const startersBox = document.getElementById('subs-starters-list');
  const benchBox = document.getElementById('subs-bench-list');

  startersBox.innerHTML = match.teamA.map((pl, idx) => {
    if (pl.isGoalkeeper || pl.isExpelled) return '';
    const sel = window.UIState.selectedSubOutIdx === idx ? 'selected' : '';
    const cardsTxt = pl.yellowCards > 0 ? '🟨' : '';
    return `<button class="sub-item ${sel}" onclick="window.UIState.selectedSubOutIdx=${idx}; openSubsModal();">
      ${sel ? '👉 ' : ''}#${pl.number} ${pl.name} (${pl.role}) ${cardsTxt} • ⚡${Math.round(pl.stats.stamina)}%
    </button>`;
  }).join('');

  benchBox.innerHTML = (match.benchA || []).map((b, bIdx) => {
    return `<button class="sub-item ${b.used ? 'disabled' : 'bench'}" ${b.used ? 'disabled' : ''} onclick="confirmSub(${bIdx})">
      ${b.used ? `✓ #${b.number} ${b.name} (Entrou)` : `🔄 #${b.number} ${b.name} (${b.role}) • VEL ${b.speed || 85} • CHU ${b.shooting || 82} — ENTRAR`}
    </button>`;
  }).join('');

  if (typeof match.updateSubsBadge === 'function') match.updateSubsBadge();
  document.getElementById('subs-modal').style.display = 'flex';
};

window.confirmSub = function (benchIdx) {
  const match = window.Game?.match;
  if (!match) return;
  const res = match.substitutePlayer(0, window.UIState.selectedSubOutIdx, benchIdx);
  if (res.ok) {
    document.getElementById('subs-modal').style.display = 'none';
    match.setPaused(false);
  }
};

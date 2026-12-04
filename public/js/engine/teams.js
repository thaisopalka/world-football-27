// SOCCER STARS 2027 - CALENDÁRIO 2026/2027, LIGAS, TIMES E MERCADO DE CARDS
// Todos os campeonatos pedidos com cores oficiais, reservas para substituição e calendário 2026/2027

const LEAGUES_DATABASE = {
  brasileirao: { id: 'brasileirao', name: 'Campeonato Brasileiro', short: 'Brasileirão', icon: '🇧🇷', season: '2026/2027', color: '#00ff88', trophy: '🏆 Taça Brasileirão' },
  libertadores: { id: 'libertadores', name: 'Copa Libertadores', short: 'Libertadores', icon: '🏆', season: '2026/2027', color: '#facc15', trophy: '🏆 Glória Eterna' },
  ingles: { id: 'ingles', name: 'Campeonato Inglês', short: 'Premier League', icon: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', season: '2026/2027', color: '#a855f7', trophy: '👑 Taça Inglesa' },
  espanhol: { id: 'espanhol', name: 'Campeonato Espanhol', short: 'LaLiga', icon: '🇪🇸', season: '2026/2027', color: '#ef4444', trophy: '🏆 Taça Espanhola' },
  italiano: { id: 'italiano', name: 'Campeonato Italiano', short: 'Serie A Itália', icon: '🇮🇹', season: '2026/2027', color: '#38bdf8', trophy: '🏆 Scudetto' },
  alemao: { id: 'alemao', name: 'Campeonato Alemão', short: 'Bundesliga', icon: '🇩🇪', season: '2026/2027', color: '#f97316', trophy: '🛡️ Salva de Prata' },
  frances: { id: 'frances', name: 'Campeonato Francês', short: 'Ligue 1', icon: '🇫🇷', season: '2026/2027', color: '#3b82f6', trophy: '🏆 Hexagone' },
  champions: { id: 'champions', name: 'UEFA Champions League', short: 'Champions', icon: '⭐', season: '2026/2027', color: '#6366f1', trophy: '🏆 Orelhuda UCL' },
  europa: { id: 'europa', name: 'UEFA Europa League', short: 'Europa League', icon: '🟠', season: '2026/2027', color: '#fb923c', trophy: '🏆 Taça Europa' }
};

function makeTeam(cfg) {
  return {
    ...cfg,
    calendar2627: cfg.calendar2627 || [
      `Ago/26 - Rodada 1 (${cfg.shortName} x Rival)`,
      `Out/26 - Oitavas Copa 2026/27`,
      `Jan/27 - Quartas de Final 2026/27`,
      `Mar/27 - Semifinal 2026/27`,
      `Mai/27 - Grande Final 2026/27`
    ],
    subs: cfg.subs || [
      { name: `${cfg.shortName} Jr.`, number: 17, role: 'ATT', speed: 89, shooting: 85, passing: 82 },
      { name: `L. Silva`, number: 15, role: 'MID', speed: 85, shooting: 80, passing: 86 },
      { name: `R. Costa`, number: 16, role: 'DEF', speed: 84, shooting: 66, passing: 80 }
    ]
  };
}

const TEAMS_DATABASE = {
  // === BRASIL / LIBERTADORES ===
  flamengo: makeTeam({
    id: 'flamengo', name: 'Flamengo', shortName: 'FLA', flag: '🔴⚫', stars: 5,
    leagues: ['brasileirao', 'libertadores'],
    colors: { primary: 0xdc2626, secondary: 0x111111, socks: 0xdc2626, pattern: 'horizontal-stripes', stripeColor: '#111111', baseColor: '#dc2626', shortsColor: '#ffffff' },
    roster: [
      { name: 'Rossi', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 22 },
      { name: 'Léo Ortiz', number: 3, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 65 },
      { name: 'Ayrton Lucas', number: 6, role: 'DEF', x: -34, z: 9, speed: 89, shooting: 75 },
      { name: 'Pulgar', number: 5, role: 'MID', x: -20, z: -8, speed: 82, shooting: 77 },
      { name: 'Gerson', number: 8, role: 'MID', x: -18, z: 8, speed: 86, shooting: 85, isStar: true },
      { name: 'Arrascaeta', number: 14, role: 'ATT', x: -6, z: -10, speed: 88, shooting: 90, isStar: true, dance: 'samba' },
      { name: 'Pedro', number: 9, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 93, isStar: true, dance: 'heart' }
    ],
    subs: [
      { name: 'Bruno Henrique', number: 27, role: 'ATT', speed: 92, shooting: 86, dance: 'robot' },
      { name: 'De La Cruz', number: 18, role: 'MID', speed: 87, shooting: 84, dance: 'griddy' },
      { name: 'Léo Pereira', number: 4, role: 'DEF', speed: 82, shooting: 64 }
    ]
  }),

  palmeiras: makeTeam({
    id: 'palmeiras', name: 'Palmeiras', shortName: 'PAL', flag: '🟢⚪', stars: 5,
    leagues: ['brasileirao', 'libertadores'],
    colors: { primary: 0x15803d, secondary: 0xffffff, socks: 0x15803d, pattern: 'solid', baseColor: '#15803d', shortsColor: '#ffffff' },
    roster: [
      { name: 'Weverton', number: 21, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'G. Gómez', number: 15, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 69 },
      { name: 'Piquerez', number: 22, role: 'DEF', x: -34, z: 9, speed: 87, shooting: 76 },
      { name: 'Aníbal M.', number: 5, role: 'MID', x: -20, z: -8, speed: 84, shooting: 77 },
      { name: 'R. Veiga', number: 23, role: 'MID', x: -18, z: 8, speed: 85, shooting: 91, isStar: true, dance: 'airplane' },
      { name: 'Estêvão', number: 41, role: 'ATT', x: -6, z: -10, speed: 95, shooting: 88, isStar: true, dance: 'griddy' },
      { name: 'Flaco López', number: 42, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 88, dance: 'siuuu' }
    ],
    subs: [
      { name: 'Felipe Anderson', number: 9, role: 'ATT', speed: 88, shooting: 84 },
      { name: 'Maurício', number: 18, role: 'MID', speed: 86, shooting: 83 },
      { name: 'Murilo', number: 26, role: 'DEF', speed: 82, shooting: 66 }
    ]
  }),

  botafogo: makeTeam({
    id: 'botafogo', name: 'Botafogo', shortName: 'BOT', flag: '⭐⚫', stars: 5,
    leagues: ['brasileirao', 'libertadores'],
    colors: { primary: 0x111827, secondary: 0xffffff, socks: 0x111827, pattern: 'vertical-stripes', stripeColor: '#ffffff', baseColor: '#111827', shortsColor: '#111827' },
    roster: [
      { name: 'John', number: 1, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Bastos', number: 15, role: 'DEF', x: -34, z: -9, speed: 85, shooting: 60 },
      { name: 'Alex Telles', number: 13, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 77 },
      { name: 'Marlon F.', number: 17, role: 'MID', x: -20, z: -8, speed: 84, shooting: 79 },
      { name: 'Almada', number: 23, role: 'MID', x: -18, z: 8, speed: 89, shooting: 86, isStar: true, dance: 'samba' },
      { name: 'Luiz Henrique', number: 7, role: 'ATT', x: -6, z: -10, speed: 94, shooting: 89, isStar: true, dance: 'robot' },
      { name: 'Igor Jesus', number: 99, role: 'ATT', x: -6, z: 10, speed: 88, shooting: 89, dance: 'heart' }
    ]
  }),

  saopaulo: makeTeam({
    id: 'saopaulo', name: 'São Paulo', shortName: 'SAO', flag: '🔴⚪', stars: 4.5,
    leagues: ['brasileirao', 'libertadores'],
    colors: { primary: 0xffffff, secondary: 0xdc2626, socks: 0xffffff, pattern: 'chest-stripes', baseColor: '#ffffff', shortsColor: '#ffffff' },
    roster: [
      { name: 'Rafael', number: 23, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Arboleda', number: 5, role: 'DEF', x: -34, z: -9, speed: 82, shooting: 60 },
      { name: 'Welington', number: 6, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 68 },
      { name: 'Alisson', number: 25, role: 'MID', x: -20, z: -8, speed: 83, shooting: 78 },
      { name: 'Luciano', number: 10, role: 'MID', x: -18, z: 8, speed: 84, shooting: 86, dance: 'heart' },
      { name: 'Lucas Moura', number: 7, role: 'ATT', x: -6, z: -10, speed: 92, shooting: 88, isStar: true, dance: 'airplane' },
      { name: 'Calleri', number: 9, role: 'ATT', x: -6, z: 10, speed: 84, shooting: 91, isStar: true, dance: 'siuuu' }
    ]
  }),

  corinthians: makeTeam({
    id: 'corinthians', name: 'Corinthians', shortName: 'COR', flag: '⚪⚫', stars: 4.5,
    leagues: ['brasileirao'],
    colors: { primary: 0xf8fafc, secondary: 0x0f172a, socks: 0xf8fafc, pattern: 'solid', baseColor: '#f8fafc', shortsColor: '#0f172a' },
    roster: [
      { name: 'Hugo Souza', number: 1, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'A. Ramalho', number: 5, role: 'DEF', x: -34, z: -9, speed: 81, shooting: 62 },
      { name: 'Matheuzinho', number: 2, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 72 },
      { name: 'Carrillo', number: 19, role: 'MID', x: -20, z: -8, speed: 85, shooting: 78 },
      { name: 'Garro', number: 10, role: 'MID', x: -18, z: 8, speed: 86, shooting: 88, isStar: true, dance: 'samba' },
      { name: 'Yuri Alberto', number: 9, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 89, dance: 'griddy' },
      { name: 'Memphis Depay', number: 94, role: 'ATT', x: -6, z: 10, speed: 89, shooting: 91, isStar: true, dance: 'robot' }
    ]
  }),

  atleticomg: makeTeam({
    id: 'atleticomg', name: 'Atlético-MG', shortName: 'CAM', flag: '🐔⚫', stars: 4.5,
    leagues: ['brasileirao', 'libertadores'],
    colors: { primary: 0x111111, secondary: 0xffffff, socks: 0xffffff, pattern: 'vertical-stripes', stripeColor: '#ffffff', baseColor: '#111111', shortsColor: '#111111' },
    roster: [
      { name: 'Everson', number: 22, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Lyanco', number: 4, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 64 },
      { name: 'G. Arana', number: 13, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 78 },
      { name: 'Alan Franco', number: 23, role: 'MID', x: -20, z: -8, speed: 84, shooting: 75 },
      { name: 'G. Scarpa', number: 6, role: 'MID', x: -18, z: 8, speed: 85, shooting: 88, isStar: true },
      { name: 'Paulinho', number: 10, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 88, isStar: true, dance: 'airplane' },
      { name: 'Hulk', number: 7, role: 'ATT', x: -6, z: 10, speed: 87, shooting: 96, isStar: true, dance: 'siuuu' }
    ]
  }),

  internacional: makeTeam({
    id: 'internacional', name: 'Internacional', shortName: 'INT', flag: '🔴⚪', stars: 4.5,
    leagues: ['brasileirao', 'libertadores'],
    colors: { primary: 0xe11d48, secondary: 0xffffff, socks: 0xffffff, pattern: 'solid', baseColor: '#e11d48', shortsColor: '#ffffff' },
    roster: [
      { name: 'Rochet', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Vitão', number: 4, role: 'DEF', x: -34, z: -9, speed: 84, shooting: 60 },
      { name: 'Bernabei', number: 26, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 74 },
      { name: 'Fernando', number: 5, role: 'MID', x: -20, z: -8, speed: 80, shooting: 75 },
      { name: 'Alan Patrick', number: 10, role: 'MID', x: -18, z: 8, speed: 84, shooting: 89, isStar: true },
      { name: 'Wesley', number: 21, role: 'ATT', x: -6, z: -10, speed: 91, shooting: 84 },
      { name: 'Borré', number: 19, role: 'ATT', x: -6, z: 10, speed: 87, shooting: 88, isStar: true }
    ]
  }),

  cruzeiro: makeTeam({
    id: 'cruzeiro', name: 'Cruzeiro', shortName: 'CRU', flag: '🔵⭐', stars: 4.5,
    leagues: ['brasileirao'],
    colors: { primary: 0x1d4ed8, secondary: 0xffffff, socks: 0x1d4ed8, pattern: 'solid', baseColor: '#1d4ed8', shortsColor: '#ffffff' },
    roster: [
      { name: 'Cássio', number: 1, role: 'GK', x: -50, z: 0, speed: 79, shooting: 20 },
      { name: 'João Marcelo', number: 43, role: 'DEF', x: -34, z: -9, speed: 82, shooting: 60 },
      { name: 'William', number: 12, role: 'DEF', x: -34, z: 9, speed: 87, shooting: 75 },
      { name: 'Lucas Romero', number: 29, role: 'MID', x: -20, z: -8, speed: 83, shooting: 74 },
      { name: 'Matheus Pereira', number: 10, role: 'MID', x: -18, z: 8, speed: 88, shooting: 89, isStar: true, dance: 'griddy' },
      { name: 'Gabriel Veron', number: 30, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 82 },
      { name: 'Kaio Jorge', number: 19, role: 'ATT', x: -6, z: 10, speed: 87, shooting: 86 }
    ]
  }),

  riverplate: makeTeam({
    id: 'riverplate', name: 'River Plate', shortName: 'RIV', flag: '⚪🔴', stars: 4.5,
    leagues: ['libertadores'],
    colors: { primary: 0xffffff, secondary: 0xdc2626, socks: 0xffffff, pattern: 'chest-stripes', baseColor: '#ffffff', shortsColor: '#111111' },
    roster: [
      { name: 'Armani', number: 1, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Pezzella', number: 6, role: 'DEF', x: -34, z: -9, speed: 81, shooting: 62 },
      { name: 'Acuña', number: 24, role: 'DEF', x: -34, z: 9, speed: 84, shooting: 78 },
      { name: 'Villagra', number: 23, role: 'MID', x: -20, z: -8, speed: 83, shooting: 74 },
      { name: 'Echeverri', number: 19, role: 'MID', x: -18, z: 8, speed: 90, shooting: 85, isStar: true },
      { name: 'Colidio', number: 11, role: 'ATT', x: -6, z: -10, speed: 88, shooting: 85 },
      { name: 'Borja', number: 9, role: 'ATT', x: -6, z: 10, speed: 85, shooting: 89, isStar: true }
    ]
  }),

  bocajuniors: makeTeam({
    id: 'bocajuniors', name: 'Boca Juniors', shortName: 'BOC', flag: '🔵🟡', stars: 4.5,
    leagues: ['libertadores'],
    colors: { primary: 0x1e3a8a, secondary: 0xfacc15, socks: 0x1e3a8a, pattern: 'chest-stripes', baseColor: '#1e3a8a', shortsColor: '#1e3a8a' },
    roster: [
      { name: 'Romero', number: 1, role: 'GK', x: -50, z: 0, speed: 79, shooting: 20 },
      { name: 'Rojo', number: 6, role: 'DEF', x: -34, z: -9, speed: 81, shooting: 64 },
      { name: 'Advíncula', number: 17, role: 'DEF', x: -34, z: 9, speed: 90, shooting: 75 },
      { name: 'Medina', number: 36, role: 'MID', x: -20, z: -8, speed: 84, shooting: 78 },
      { name: 'Zenón', number: 22, role: 'MID', x: -18, z: 8, speed: 87, shooting: 84 },
      { name: 'Merentiel', number: 16, role: 'ATT', x: -6, z: -10, speed: 86, shooting: 86 },
      { name: 'Cavani', number: 10, role: 'ATT', x: -6, z: 10, speed: 83, shooting: 90, isStar: true }
    ]
  }),

  // === ESPANHA / CHAMPIONS / EUROPA ===
  realmadrid: makeTeam({
    id: 'realmadrid', name: 'Real Madrid', shortName: 'RMA', flag: '👑⚪', stars: 5,
    leagues: ['espanhol', 'champions'],
    colors: { primary: 0xffffff, secondary: 0xfacc15, socks: 0xffffff, pattern: 'solid', baseColor: '#ffffff', shortsColor: '#ffffff' },
    roster: [
      { name: 'Courtois', number: 1, role: 'GK', x: -50, z: 0, speed: 83, shooting: 20 },
      { name: 'Éder Militão', number: 3, role: 'DEF', x: -34, z: -9, speed: 87, shooting: 65 },
      { name: 'Rüdiger', number: 22, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 64 },
      { name: 'Valverde', number: 8, role: 'MID', x: -20, z: -8, speed: 92, shooting: 90, isStar: true },
      { name: 'Bellingham', number: 5, role: 'MID', x: -18, z: 8, speed: 86, shooting: 89, isStar: true, dance: 'heart' },
      { name: 'Vini Jr.', number: 7, role: 'ATT', x: -6, z: -10, speed: 97, shooting: 92, isStar: true, dance: 'samba' },
      { name: 'Mbappé', number: 9, role: 'ATT', x: -6, z: 10, speed: 98, shooting: 94, isStar: true, dance: 'griddy' }
    ],
    subs: [
      { name: 'Rodrygo', number: 11, role: 'ATT', speed: 92, shooting: 88, dance: 'samba' },
      { name: 'Endrick', number: 16, role: 'ATT', speed: 91, shooting: 87, dance: 'robot' },
      { name: 'Camavinga', number: 6, role: 'MID', speed: 87, shooting: 78 }
    ]
  }),

  barcelona: makeTeam({
    id: 'barcelona', name: 'FC Barcelona', shortName: 'BAR', flag: '🔵🔴', stars: 5,
    leagues: ['espanhol', 'champions'],
    colors: { primary: 0x1e3a8a, secondary: 0x991b1b, socks: 0x1e3a8a, pattern: 'vertical-stripes', stripeColor: '#991b1b', baseColor: '#1e3a8a', shortsColor: '#1e3a8a' },
    roster: [
      { name: 'Ter Stegen', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Koundé', number: 23, role: 'DEF', x: -34, z: -9, speed: 86, shooting: 65 },
      { name: 'Cubarsí', number: 2, role: 'DEF', x: -34, z: 9, speed: 83, shooting: 60 },
      { name: 'Pedri', number: 8, role: 'MID', x: -20, z: -8, speed: 86, shooting: 84, isStar: true },
      { name: 'Raphinha', number: 11, role: 'MID', x: -18, z: 8, speed: 93, shooting: 89, isStar: true, dance: 'samba' },
      { name: 'Lamine Yamal', number: 19, role: 'ATT', x: -6, z: -10, speed: 94, shooting: 88, isStar: true, dance: 'griddy' },
      { name: 'Lewandowski', number: 9, role: 'ATT', x: -6, z: 10, speed: 84, shooting: 94, isStar: true, dance: 'siuuu' }
    ]
  }),

  atleticomadrid: makeTeam({
    id: 'atleticomadrid', name: 'Atlético de Madrid', shortName: 'ATM', flag: '🔴⚪', stars: 4.5,
    leagues: ['espanhol', 'champions'],
    colors: { primary: 0xdc2626, secondary: 0xffffff, socks: 0x1e3a8a, pattern: 'vertical-stripes', stripeColor: '#ffffff', baseColor: '#dc2626', shortsColor: '#1e3a8a' },
    roster: [
      { name: 'Oblak', number: 13, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Giménez', number: 2, role: 'DEF', x: -34, z: -9, speed: 82, shooting: 62 },
      { name: 'Molina', number: 16, role: 'DEF', x: -34, z: 9, speed: 87, shooting: 74 },
      { name: 'De Paul', number: 5, role: 'MID', x: -20, z: -8, speed: 84, shooting: 82 },
      { name: 'Gallagher', number: 4, role: 'MID', x: -18, z: 8, speed: 85, shooting: 80 },
      { name: 'Griezmann', number: 7, role: 'ATT', x: -6, z: -10, speed: 86, shooting: 90, isStar: true, dance: 'robot' },
      { name: 'J. Álvarez', number: 19, role: 'ATT', x: -6, z: 10, speed: 90, shooting: 89, isStar: true }
    ]
  }),

  athletic: makeTeam({
    id: 'athletic', name: 'Athletic Bilbao', shortName: 'ATH', flag: '🔴⚪', stars: 4.5,
    leagues: ['espanhol', 'europa'],
    colors: { primary: 0xdc2626, secondary: 0xffffff, socks: 0x111111, pattern: 'vertical-stripes', stripeColor: '#ffffff', baseColor: '#dc2626', shortsColor: '#111111' },
    roster: [
      { name: 'Unai Simón', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Vivian', number: 3, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 58 },
      { name: 'De Marcos', number: 18, role: 'DEF', x: -34, z: 9, speed: 84, shooting: 70 },
      { name: 'Sancet', number: 8, role: 'MID', x: -20, z: -8, speed: 85, shooting: 84 },
      { name: 'Ruiz de G.', number: 16, role: 'MID', x: -18, z: 8, speed: 82, shooting: 76 },
      { name: 'Nico Williams', number: 10, role: 'ATT', x: -6, z: -10, speed: 95, shooting: 86, isStar: true, dance: 'griddy' },
      { name: 'Iñaki Williams', number: 9, role: 'ATT', x: -6, z: 10, speed: 94, shooting: 85 }
    ]
  }),

  // === INGLATERRA / CHAMPIONS / EUROPA ===
  mancity: makeTeam({
    id: 'mancity', name: 'Manchester City', shortName: 'MCI', flag: '🩵🦈', stars: 5,
    leagues: ['ingles', 'champions'],
    colors: { primary: 0x38bdf8, secondary: 0xffffff, socks: 0x38bdf8, pattern: 'solid', baseColor: '#38bdf8', shortsColor: '#ffffff' },
    roster: [
      { name: 'Ederson', number: 31, role: 'GK', x: -50, z: 0, speed: 81, shooting: 25 },
      { name: 'Rúben Dias', number: 3, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 62 },
      { name: 'Gvardiol', number: 24, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 76 },
      { name: 'Rodri', number: 16, role: 'MID', x: -20, z: -8, speed: 83, shooting: 89, isStar: true },
      { name: 'De Bruyne', number: 17, role: 'MID', x: -18, z: 8, speed: 84, shooting: 91, isStar: true },
      { name: 'Foden', number: 47, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 89, isStar: true, dance: 'robot' },
      { name: 'Haaland', number: 9, role: 'ATT', x: -6, z: 10, speed: 92, shooting: 96, isStar: true, dance: 'siuuu' }
    ]
  }),

  liverpool: makeTeam({
    id: 'liverpool', name: 'Liverpool FC', shortName: 'LIV', flag: '🔴🦅', stars: 5,
    leagues: ['ingles', 'champions'],
    colors: { primary: 0xb91c1c, secondary: 0xfacc15, socks: 0xb91c1c, pattern: 'solid', baseColor: '#b91c1c', shortsColor: '#b91c1c' },
    roster: [
      { name: 'Alisson', number: 1, role: 'GK', x: -50, z: 0, speed: 83, shooting: 20 },
      { name: 'Van Dijk', number: 4, role: 'DEF', x: -34, z: -9, speed: 86, shooting: 68, isStar: true },
      { name: 'Alexander-A.', number: 66, role: 'DEF', x: -34, z: 9, speed: 85, shooting: 87 },
      { name: 'Mac Allister', number: 10, role: 'MID', x: -20, z: -8, speed: 85, shooting: 85 },
      { name: 'Szoboszlai', number: 8, role: 'MID', x: -18, z: 8, speed: 88, shooting: 89 },
      { name: 'Luis Díaz', number: 7, role: 'ATT', x: -6, z: -10, speed: 93, shooting: 87, dance: 'samba' },
      { name: 'M. Salah', number: 11, role: 'ATT', x: -6, z: 10, speed: 92, shooting: 94, isStar: true, dance: 'heart' }
    ]
  }),

  arsenal: makeTeam({
    id: 'arsenal', name: 'Arsenal', shortName: 'ARS', flag: '🔴⚪', stars: 5,
    leagues: ['ingles', 'champions'],
    colors: { primary: 0xef4444, secondary: 0xffffff, socks: 0xffffff, pattern: 'solid', baseColor: '#ef4444', shortsColor: '#ffffff' },
    roster: [
      { name: 'David Raya', number: 22, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Saliba', number: 2, role: 'DEF', x: -34, z: -9, speed: 87, shooting: 60 },
      { name: 'Gabriel M.', number: 6, role: 'DEF', x: -34, z: 9, speed: 84, shooting: 65 },
      { name: 'Declan Rice', number: 41, role: 'MID', x: -20, z: -8, speed: 85, shooting: 83 },
      { name: 'Ødegaard', number: 8, role: 'MID', x: -18, z: 8, speed: 86, shooting: 88, isStar: true },
      { name: 'Saka', number: 7, role: 'ATT', x: -6, z: -10, speed: 91, shooting: 89, isStar: true, dance: 'griddy' },
      { name: 'Havertz', number: 29, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 86 }
    ]
  }),

  chelsea: makeTeam({
    id: 'chelsea', name: 'Chelsea', shortName: 'CHE', flag: '🔵🦁', stars: 4.5,
    leagues: ['ingles', 'europa'],
    colors: { primary: 0x2563eb, secondary: 0xffffff, socks: 0xffffff, pattern: 'solid', baseColor: '#2563eb', shortsColor: '#2563eb' },
    roster: [
      { name: 'R. Sánchez', number: 1, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Colwill', number: 6, role: 'DEF', x: -34, z: -9, speed: 84, shooting: 60 },
      { name: 'Cucurella', number: 3, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 70 },
      { name: 'Caicedo', number: 25, role: 'MID', x: -20, z: -8, speed: 86, shooting: 78 },
      { name: 'Enzo F.', number: 8, role: 'MID', x: -18, z: 8, speed: 84, shooting: 84 },
      { name: 'Cole Palmer', number: 20, role: 'ATT', x: -6, z: -10, speed: 88, shooting: 91, isStar: true, dance: 'robot' },
      { name: 'N. Jackson', number: 15, role: 'ATT', x: -6, z: 10, speed: 91, shooting: 85 }
    ]
  }),

  manutd: makeTeam({
    id: 'manutd', name: 'Man United', shortName: 'MUN', flag: '🔴😈', stars: 4.5,
    leagues: ['ingles', 'europa'],
    colors: { primary: 0xdc2626, secondary: 0x111111, socks: 0x111111, pattern: 'solid', baseColor: '#dc2626', shortsColor: '#ffffff' },
    roster: [
      { name: 'Onana', number: 24, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'L. Martínez', number: 6, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 62 },
      { name: 'Dalot', number: 20, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 75 },
      { name: 'Mainoo', number: 37, role: 'MID', x: -20, z: -8, speed: 84, shooting: 79 },
      { name: 'Bruno F.', number: 8, role: 'MID', x: -18, z: 8, speed: 84, shooting: 89, isStar: true },
      { name: 'Garnacho', number: 17, role: 'ATT', x: -6, z: -10, speed: 92, shooting: 85, dance: 'siuuu' },
      { name: 'Højlund', number: 9, role: 'ATT', x: -6, z: 10, speed: 89, shooting: 86 }
    ]
  }),

  // === ITÁLIA / CHAMPIONS / EUROPA ===
  inter: makeTeam({
    id: 'inter', name: 'Inter de Milão', shortName: 'INT', flag: '🔵⚫', stars: 5,
    leagues: ['italiano', 'champions'],
    colors: { primary: 0x1d4ed8, secondary: 0x0f172a, socks: 0x0f172a, pattern: 'vertical-stripes', stripeColor: '#0f172a', baseColor: '#1d4ed8', shortsColor: '#0f172a' },
    roster: [
      { name: 'Sommer', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Bastoni', number: 95, role: 'DEF', x: -34, z: -9, speed: 84, shooting: 68 },
      { name: 'Dimarco', number: 32, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 85 },
      { name: 'Barella', number: 23, role: 'MID', x: -20, z: -8, speed: 87, shooting: 84, isStar: true },
      { name: 'Çalhanoğlu', number: 20, role: 'MID', x: -18, z: 8, speed: 82, shooting: 90 },
      { name: 'Thuram', number: 9, role: 'ATT', x: -6, z: -10, speed: 91, shooting: 87, dance: 'griddy' },
      { name: 'Lautaro M.', number: 10, role: 'ATT', x: -6, z: 10, speed: 89, shooting: 92, isStar: true, dance: 'heart' }
    ]
  }),

  milan: makeTeam({
    id: 'milan', name: 'AC Milan', shortName: 'MIL', flag: '🔴⚫', stars: 4.5,
    leagues: ['italiano', 'champions'],
    colors: { primary: 0xdc2626, secondary: 0x111111, socks: 0x111111, pattern: 'vertical-stripes', stripeColor: '#111111', baseColor: '#dc2626', shortsColor: '#ffffff' },
    roster: [
      { name: 'Maignan', number: 16, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Tomori', number: 23, role: 'DEF', x: -34, z: -9, speed: 88, shooting: 60 },
      { name: 'Theo H.', number: 19, role: 'DEF', x: -34, z: 9, speed: 95, shooting: 83, isStar: true },
      { name: 'Reijnders', number: 14, role: 'MID', x: -20, z: -8, speed: 86, shooting: 84 },
      { name: 'Pulisic', number: 11, role: 'MID', x: -18, z: 8, speed: 89, shooting: 86 },
      { name: 'Rafael Leão', number: 10, role: 'ATT', x: -6, z: -10, speed: 95, shooting: 87, isStar: true, dance: 'samba' },
      { name: 'Morata', number: 7, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 86 }
    ]
  }),

  juventus: makeTeam({
    id: 'juventus', name: 'Juventus', shortName: 'JUV', flag: '⚪⚫', stars: 4.5,
    leagues: ['italiano', 'champions'],
    colors: { primary: 0xffffff, secondary: 0x111111, socks: 0xffffff, pattern: 'vertical-stripes', stripeColor: '#111111', baseColor: '#ffffff', shortsColor: '#ffffff' },
    roster: [
      { name: 'Di Gregorio', number: 29, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Bremer', number: 3, role: 'DEF', x: -34, z: -9, speed: 86, shooting: 64 },
      { name: 'Cambiaso', number: 27, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 76 },
      { name: 'Thuram', number: 19, role: 'MID', x: -20, z: -8, speed: 85, shooting: 78 },
      { name: 'Koopmeiners', number: 8, role: 'MID', x: -18, z: 8, speed: 83, shooting: 86 },
      { name: 'Yıldız', number: 10, role: 'ATT', x: -6, z: -10, speed: 89, shooting: 85, isStar: true },
      { name: 'Vlahović', number: 9, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 90, isStar: true }
    ]
  }),

  roma: makeTeam({
    id: 'roma', name: 'AS Roma', shortName: 'ROM', flag: '🟠🔴', stars: 4.5,
    leagues: ['italiano', 'europa'],
    colors: { primary: 0x991b1b, secondary: 0xf59e0b, socks: 0x991b1b, pattern: 'solid', baseColor: '#991b1b', shortsColor: '#991b1b' },
    roster: [
      { name: 'Svilar', number: 99, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Mancini', number: 23, role: 'DEF', x: -34, z: -9, speed: 81, shooting: 65 },
      { name: 'Angeliño', number: 3, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 74 },
      { name: 'Koné', number: 17, role: 'MID', x: -20, z: -8, speed: 85, shooting: 78 },
      { name: 'Pellegrini', number: 7, role: 'MID', x: -18, z: 8, speed: 83, shooting: 85 },
      { name: 'Dybala', number: 21, role: 'ATT', x: -6, z: -10, speed: 86, shooting: 90, isStar: true, dance: 'heart' },
      { name: 'Dovbyk', number: 11, role: 'ATT', x: -6, z: 10, speed: 85, shooting: 88 }
    ]
  }),

  // === ALEMANHA / CHAMPIONS / EUROPA ===
  bayern: makeTeam({
    id: 'bayern', name: 'Bayern de Munique', shortName: 'BAY', flag: '🔴⚪', stars: 5,
    leagues: ['alemao', 'champions'],
    colors: { primary: 0xdc2626, secondary: 0xffffff, socks: 0xdc2626, pattern: 'solid', baseColor: '#dc2626', shortsColor: '#dc2626' },
    roster: [
      { name: 'Neuer', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 25 },
      { name: 'Upamecano', number: 2, role: 'DEF', x: -34, z: -9, speed: 86, shooting: 58 },
      { name: 'A. Davies', number: 19, role: 'DEF', x: -34, z: 9, speed: 96, shooting: 74 },
      { name: 'Kimmich', number: 6, role: 'MID', x: -20, z: -8, speed: 84, shooting: 86 },
      { name: 'Musiala', number: 42, role: 'MID', x: -18, z: 8, speed: 92, shooting: 89, isStar: true, dance: 'griddy' },
      { name: 'Olise', number: 17, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 87 },
      { name: 'Harry Kane', number: 9, role: 'ATT', x: -6, z: 10, speed: 84, shooting: 96, isStar: true, dance: 'airplane' }
    ]
  }),

  leverkusen: makeTeam({
    id: 'leverkusen', name: 'Bayer Leverkusen', shortName: 'LEV', flag: '🔴⚫', stars: 5,
    leagues: ['alemao', 'champions'],
    colors: { primary: 0x111111, secondary: 0xef4444, socks: 0x111111, pattern: 'chest-stripes', baseColor: '#111111', shortsColor: '#111111' },
    roster: [
      { name: 'Hrádecký', number: 1, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Tah', number: 4, role: 'DEF', x: -34, z: -9, speed: 84, shooting: 62 },
      { name: 'Grimaldo', number: 20, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 86, isStar: true },
      { name: 'Xhaka', number: 34, role: 'MID', x: -20, z: -8, speed: 80, shooting: 85 },
      { name: 'Frimpong', number: 30, role: 'MID', x: -18, z: 8, speed: 96, shooting: 83 },
      { name: 'Wirtz', number: 10, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 89, isStar: true, dance: 'robot' },
      { name: 'Boniface', number: 22, role: 'ATT', x: -6, z: 10, speed: 88, shooting: 88 }
    ]
  }),

  dortmund: makeTeam({
    id: 'dortmund', name: 'Borussia Dortmund', shortName: 'BVB', flag: '🟡⚫', stars: 4.5,
    leagues: ['alemao', 'champions'],
    colors: { primary: 0xfacc15, secondary: 0x111111, socks: 0xfacc15, pattern: 'solid', baseColor: '#facc15', shortsColor: '#111111' },
    roster: [
      { name: 'Kobel', number: 1, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Schlotterbeck', number: 4, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 62 },
      { name: 'Ryerson', number: 26, role: 'DEF', x: -34, z: 9, speed: 85, shooting: 70 },
      { name: 'Sabitzer', number: 20, role: 'MID', x: -20, z: -8, speed: 83, shooting: 84 },
      { name: 'Brandt', number: 10, role: 'MID', x: -18, z: 8, speed: 85, shooting: 85 },
      { name: 'Adeyemi', number: 27, role: 'ATT', x: -6, z: -10, speed: 97, shooting: 84, isStar: true },
      { name: 'Guirassy', number: 9, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 89, isStar: true }
    ]
  }),

  // === FRANÇA / CHAMPIONS / EUROPA ===
  psg: makeTeam({
    id: 'psg', name: 'Paris Saint-Germain', shortName: 'PSG', flag: '🔵🔴', stars: 5,
    leagues: ['frances', 'champions'],
    colors: { primary: 0x0f172a, secondary: 0xef4444, socks: 0x0f172a, pattern: 'chest-stripes', baseColor: '#0f172a', shortsColor: '#0f172a' },
    roster: [
      { name: 'Donnarumma', number: 1, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Marquinhos', number: 5, role: 'DEF', x: -34, z: -9, speed: 84, shooting: 62 },
      { name: 'Hakimi', number: 2, role: 'DEF', x: -34, z: 9, speed: 96, shooting: 82, isStar: true },
      { name: 'Vitinha', number: 17, role: 'MID', x: -20, z: -8, speed: 87, shooting: 85, isStar: true },
      { name: 'João Neves', number: 87, role: 'MID', x: -18, z: 8, speed: 86, shooting: 80 },
      { name: 'Barcola', number: 29, role: 'ATT', x: -6, z: -10, speed: 94, shooting: 86, dance: 'griddy' },
      { name: 'Dembélé', number: 10, role: 'ATT', x: -6, z: 10, speed: 95, shooting: 88, isStar: true, dance: 'robot' }
    ]
  }),

  marseille: makeTeam({
    id: 'marseille', name: 'Olympique Marseille', shortName: 'OM', flag: '⚪🩵', stars: 4.5,
    leagues: ['frances', 'europa'],
    colors: { primary: 0xffffff, secondary: 0x38bdf8, socks: 0xffffff, pattern: 'solid', baseColor: '#ffffff', shortsColor: '#ffffff' },
    roster: [
      { name: 'Rulli', number: 1, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Balerdi', number: 5, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 60 },
      { name: 'Murillo', number: 62, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 70 },
      { name: 'Højbjerg', number: 23, role: 'MID', x: -20, z: -8, speed: 81, shooting: 78 },
      { name: 'Rabiot', number: 25, role: 'MID', x: -18, z: 8, speed: 84, shooting: 83 },
      { name: 'Greenwood', number: 10, role: 'ATT', x: -6, z: -10, speed: 90, shooting: 88, isStar: true },
      { name: 'Wahi', number: 9, role: 'ATT', x: -6, z: 10, speed: 90, shooting: 85 }
    ]
  }),

  monaco: makeTeam({
    id: 'monaco', name: 'AS Monaco', shortName: 'ASM', flag: '🔴⚪', stars: 4.5,
    leagues: ['frances', 'champions'],
    colors: { primary: 0xef4444, secondary: 0xffffff, socks: 0xffffff, pattern: 'vertical-stripes', stripeColor: '#ffffff', baseColor: '#ef4444', shortsColor: '#ffffff' },
    roster: [
      { name: 'Majecki', number: 1, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Singo', number: 17, role: 'DEF', x: -34, z: -9, speed: 88, shooting: 64 },
      { name: 'Vanderson', number: 2, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 74 },
      { name: 'Zakaria', number: 6, role: 'MID', x: -20, z: -8, speed: 86, shooting: 77 },
      { name: 'Golovin', number: 10, role: 'MID', x: -18, z: 8, speed: 86, shooting: 85, isStar: true },
      { name: 'Akliouche', number: 11, role: 'ATT', x: -6, z: -10, speed: 88, shooting: 83 },
      { name: 'Embolo', number: 36, role: 'ATT', x: -6, z: 10, speed: 88, shooting: 85 }
    ]
  }),

  lyon: makeTeam({
    id: 'lyon', name: 'Olympique Lyon', shortName: 'OL', flag: '⚪🔵', stars: 4.5,
    leagues: ['frances', 'europa'],
    colors: { primary: 0xffffff, secondary: 0x1d4ed8, socks: 0xffffff, pattern: 'chest-stripes', baseColor: '#ffffff', shortsColor: '#ffffff' },
    roster: [
      { name: 'Lucas Perri', number: 23, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Mata', number: 22, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 60 },
      { name: 'Tagliafico', number: 3, role: 'DEF', x: -34, z: 9, speed: 84, shooting: 70 },
      { name: 'Tolisso', number: 8, role: 'MID', x: -20, z: -8, speed: 82, shooting: 81 },
      { name: 'Cherki', number: 18, role: 'MID', x: -18, z: 8, speed: 88, shooting: 85, isStar: true },
      { name: 'Fofana', number: 11, role: 'ATT', x: -6, z: -10, speed: 92, shooting: 82 },
      { name: 'Lacazette', number: 10, role: 'ATT', x: -6, z: 10, speed: 83, shooting: 88, isStar: true }
    ]
  }),

  // === PORTUGAL / EUROPA LEAGUE ===
  porto: makeTeam({
    id: 'porto', name: 'FC Porto', shortName: 'POR', flag: '🔵⚪', stars: 4.5,
    leagues: ['europa'],
    colors: { primary: 0x1d4ed8, secondary: 0xffffff, socks: 0xffffff, pattern: 'vertical-stripes', stripeColor: '#ffffff', baseColor: '#1d4ed8', shortsColor: '#1d4ed8' },
    roster: [
      { name: 'Diogo Costa', number: 99, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Nehuén Pérez', number: 24, role: 'DEF', x: -34, z: -9, speed: 83, shooting: 60 },
      { name: 'Moura', number: 74, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 72 },
      { name: 'Varela', number: 22, role: 'MID', x: -20, z: -8, speed: 84, shooting: 78 },
      { name: 'Nico González', number: 16, role: 'MID', x: -18, z: 8, speed: 84, shooting: 83 },
      { name: 'Pepê', number: 11, role: 'ATT', x: -6, z: -10, speed: 91, shooting: 84 },
      { name: 'Samu Omorodion', number: 9, role: 'ATT', x: -6, z: 10, speed: 90, shooting: 88, isStar: true }
    ]
  }),

  benfica: makeTeam({
    id: 'benfica', name: 'SL Benfica', shortName: 'SLB', flag: '🔴🦅', stars: 4.5,
    leagues: ['champions', 'europa'],
    colors: { primary: 0xdc2626, secondary: 0xffffff, socks: 0xdc2626, pattern: 'solid', baseColor: '#dc2626', shortsColor: '#ffffff' },
    roster: [
      { name: 'Trubin', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Otamendi', number: 30, role: 'DEF', x: -34, z: -9, speed: 80, shooting: 64 },
      { name: 'Carreras', number: 3, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 75 },
      { name: 'Florentino', number: 61, role: 'MID', x: -20, z: -8, speed: 84, shooting: 74 },
      { name: 'Kökçü', number: 10, role: 'MID', x: -18, z: 8, speed: 84, shooting: 87 },
      { name: 'Di María', number: 11, role: 'ATT', x: -6, z: -10, speed: 87, shooting: 89, isStar: true, dance: 'heart' },
      { name: 'Pavlidis', number: 14, role: 'ATT', x: -6, z: 10, speed: 86, shooting: 87 }
    ]
  })
};

// Catálogo de Mercado de Transferências (Associação direta: Quantidade de Cards -> Preço do Jogador!)
const MARKET_PLAYERS = [
  { id: 'mkt_endrick', name: 'Endrick', ovr: 82, role: 'ATT', speed: 91, shooting: 86, tier: 'Prata Craque', cardPrice: 10, sellCards: 5, flag: '🇧🇷', dance: 'robot' },
  { id: 'mkt_estevao', name: 'Estêvão', ovr: 84, role: 'ATT', speed: 95, shooting: 88, tier: 'Ouro', cardPrice: 20, sellCards: 10, flag: '🇧🇷', dance: 'griddy' },
  { id: 'mkt_yamal', name: 'Lamine Yamal', ovr: 87, role: 'ATT', speed: 94, shooting: 88, tier: 'Ouro Raro', cardPrice: 25, sellCards: 12, flag: '🇪🇸', dance: 'griddy' },
  { id: 'mkt_bellingham', name: 'Jude Bellingham', ovr: 90, role: 'MID', speed: 86, shooting: 89, tier: 'Super Astro', cardPrice: 40, sellCards: 20, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dance: 'heart' },
  { id: 'mkt_vinijr', name: 'Vini Jr.', ovr: 92, role: 'ATT', speed: 97, shooting: 92, tier: 'Super Astro', cardPrice: 50, sellCards: 25, flag: '🇧🇷', dance: 'samba' },
  { id: 'mkt_mbappe', name: 'Kylian Mbappé', ovr: 92, role: 'ATT', speed: 98, shooting: 94, tier: 'Super Astro', cardPrice: 50, sellCards: 25, flag: '🇫🇷', dance: 'griddy' },
  { id: 'mkt_haaland', name: 'Erling Haaland', ovr: 92, role: 'ATT', speed: 92, shooting: 96, tier: 'Super Astro', cardPrice: 50, sellCards: 25, flag: '🇳🇴', dance: 'siuuu' },
  { id: 'mkt_neymar', name: 'Neymar Jr.', ovr: 91, role: 'ATT', speed: 91, shooting: 90, tier: 'Super Astro', cardPrice: 45, sellCards: 22, flag: '🇧🇷', dance: 'samba' },
  { id: 'mkt_messi', name: 'Lionel Messi', ovr: 94, role: 'ATT', speed: 87, shooting: 95, tier: 'Lenda Prime', cardPrice: 80, sellCards: 40, flag: '🇦🇷', dance: 'heart' },
  { id: 'mkt_cr7', name: 'Cristiano Ronaldo', ovr: 94, role: 'ATT', speed: 89, shooting: 96, tier: 'Lenda Prime', cardPrice: 80, sellCards: 40, flag: '🇵🇹', dance: 'siuuu' },
  { id: 'mkt_r9', name: 'Ronaldo Fenômeno', ovr: 96, role: 'ATT', speed: 97, shooting: 96, tier: 'Ícone 2027', cardPrice: 100, sellCards: 50, flag: '🇧🇷', dance: 'samba' },
  { id: 'mkt_pele', name: 'Rei Pelé', ovr: 98, role: 'ATT', speed: 96, shooting: 98, tier: 'Ícone Supremo', cardPrice: 120, sellCards: 60, flag: '🇧🇷', dance: 'airplane' }
];

function getTeamsByLeague(leagueId) {
  const list = [];
  for (const key in TEAMS_DATABASE) {
    const t = TEAMS_DATABASE[key];
    if (!leagueId || leagueId === 'all' || (t.leagues && t.leagues.includes(leagueId))) {
      list.push(t);
    }
  }
  return list;
}

if (typeof window !== 'undefined') {
  window.TEAMS_DATABASE = TEAMS_DATABASE;
  window.LEAGUES_DATABASE = LEAGUES_DATABASE;
  window.MARKET_PLAYERS = MARKET_PLAYERS;
  window.getTeamsByLeague = getTeamsByLeague;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TEAMS_DATABASE, LEAGUES_DATABASE, MARKET_PLAYERS, getTeamsByLeague };
}

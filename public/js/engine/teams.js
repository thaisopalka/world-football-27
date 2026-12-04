// WORLD FOOTBALL 27 - PRIME TEAMS DATABASE
// Times oficiais da UEFA Champions League e do Campeonato Brasileiro Série A com elencos e uniformes reais

const TEAMS_DATABASE = {
  // ===============================
  // CAMPEONATO BRASILEIRO SÉRIE A
  // ===============================
  flamengo: {
    id: 'flamengo',
    name: 'Flamengo',
    shortName: 'FLA',
    league: 'Brasileirão Série A',
    flag: '🔴⚫',
    stars: 5,
    colors: {
      primary: 0xcc0000,
      secondary: 0x111111,
      socks: 0xcc0000,
      pattern: 'horizontal-stripes',
      stripeColor: '#111111',
      baseColor: '#cc0000',
      shortsColor: '#ffffff'
    },
    roster: [
      { name: 'Rossi', number: 1, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Léo Pereira', number: 4, role: 'DEF', x: -34, z: -9, speed: 82, shooting: 62 },
      { name: 'Ayrton Lucas', number: 6, role: 'DEF', x: -34, z: 9, speed: 88, shooting: 74 },
      { name: 'Pulgar', number: 5, role: 'MID', x: -20, z: -8, speed: 82, shooting: 76 },
      { name: 'De La Cruz', number: 18, role: 'MID', x: -18, z: 8, speed: 86, shooting: 84 },
      { name: 'Arrascaeta', number: 14, role: 'ATT', x: -6, z: -10, speed: 87, shooting: 89, isStar: true },
      { name: 'Pedro', number: 9, role: 'ATT', x: -6, z: 10, speed: 85, shooting: 93, isStar: true }
    ]
  },

  palmeiras: {
    id: 'palmeiras',
    name: 'Palmeiras',
    shortName: 'PAL',
    league: 'Brasileirão Série A',
    flag: '🟢⚪',
    stars: 5,
    colors: {
      primary: 0x064e3b,
      secondary: 0xffffff,
      socks: 0x064e3b,
      pattern: 'solid',
      baseColor: '#064e3b',
      shortsColor: '#ffffff'
    },
    roster: [
      { name: 'Weverton', number: 21, role: 'GK', x: 50, z: 0, speed: 81, shooting: 20 },
      { name: 'G. Gómez', number: 15, role: 'DEF', x: 34, z: 9, speed: 83, shooting: 68 },
      { name: 'Piquerez', number: 22, role: 'DEF', x: 34, z: -9, speed: 86, shooting: 75 },
      { name: 'Aníbal Moreno', number: 5, role: 'MID', x: 20, z: 8, speed: 84, shooting: 77 },
      { name: 'R. Veiga', number: 23, role: 'MID', x: 18, z: -8, speed: 85, shooting: 90, isStar: true },
      { name: 'Estêvão', number: 41, role: 'ATT', x: 6, z: -10, speed: 94, shooting: 87, isStar: true },
      { name: 'Flaco López', number: 42, role: 'ATT', x: 6, z: 10, speed: 86, shooting: 88 }
    ]
  },

  saopaulo: {
    id: 'saopaulo',
    name: 'São Paulo FC',
    shortName: 'SAO',
    league: 'Brasileirão Série A',
    flag: '🔴⚪⚫',
    stars: 4.5,
    colors: {
      primary: 0xffffff,
      secondary: 0xcc0000,
      socks: 0xffffff,
      pattern: 'chest-stripes',
      baseColor: '#ffffff',
      shortsColor: '#ffffff'
    },
    roster: [
      { name: 'Rafael', number: 23, role: 'GK', x: -50, z: 0, speed: 80, shooting: 20 },
      { name: 'Arboleda', number: 5, role: 'DEF', x: -34, z: -9, speed: 82, shooting: 60 },
      { name: 'Welington', number: 6, role: 'DEF', x: -34, z: 9, speed: 86, shooting: 68 },
      { name: 'Alisson', number: 25, role: 'MID', x: -20, z: -8, speed: 83, shooting: 78 },
      { name: 'Luciano', number: 10, role: 'MID', x: -18, z: 8, speed: 84, shooting: 86 },
      { name: 'Lucas Moura', number: 7, role: 'ATT', x: -6, z: -10, speed: 92, shooting: 88, isStar: true },
      { name: 'Calleri', number: 9, role: 'ATT', x: -6, z: 10, speed: 84, shooting: 91, isStar: true }
    ]
  },

  corinthians: {
    id: 'corinthians',
    name: 'Corinthians',
    shortName: 'COR',
    league: 'Brasileirão Série A',
    flag: '⚪⚫',
    stars: 4.5,
    colors: {
      primary: 0xffffff,
      secondary: 0x111111,
      socks: 0xffffff,
      pattern: 'solid',
      baseColor: '#ffffff',
      shortsColor: '#111111'
    },
    roster: [
      { name: 'Hugo Souza', number: 1, role: 'GK', x: 50, z: 0, speed: 82, shooting: 20 },
      { name: 'A. Ramalho', number: 5, role: 'DEF', x: 34, z: 9, speed: 81, shooting: 62 },
      { name: 'Fagner', number: 23, role: 'DEF', x: 34, z: -9, speed: 83, shooting: 72 },
      { name: 'Raniele', number: 14, role: 'MID', x: 20, z: 8, speed: 83, shooting: 75 },
      { name: 'Garro', number: 10, role: 'MID', x: 18, z: -8, speed: 85, shooting: 87, isStar: true },
      { name: 'Yuri Alberto', number: 9, role: 'ATT', x: 6, z: -10, speed: 89, shooting: 88 },
      { name: 'Memphis Depay', number: 94, role: 'ATT', x: 6, z: 10, speed: 88, shooting: 91, isStar: true }
    ]
  },

  botafogo: {
    id: 'botafogo',
    name: 'Botafogo',
    shortName: 'BOT',
    league: 'Brasileirão Série A',
    flag: '⭐⚫',
    stars: 5,
    colors: {
      primary: 0x111111,
      secondary: 0xffffff,
      socks: 0x111111,
      pattern: 'vertical-stripes',
      stripeColor: '#ffffff',
      baseColor: '#111111',
      shortsColor: '#111111'
    },
    roster: [
      { name: 'John', number: 1, role: 'GK', x: -50, z: 0, speed: 81, shooting: 20 },
      { name: 'Bastos', number: 15, role: 'DEF', x: -34, z: -9, speed: 84, shooting: 60 },
      { name: 'Alex Telles', number: 13, role: 'DEF', x: -34, z: 9, speed: 85, shooting: 76 },
      { name: 'Marlon Freitas', number: 17, role: 'MID', x: -20, z: -8, speed: 84, shooting: 79 },
      { name: 'Almada', number: 23, role: 'MID', x: -18, z: 8, speed: 88, shooting: 86, isStar: true },
      { name: 'Luiz Henrique', number: 7, role: 'ATT', x: -6, z: -10, speed: 94, shooting: 89, isStar: true },
      { name: 'Igor Jesus', number: 99, role: 'ATT', x: -6, z: 10, speed: 88, shooting: 89 }
    ]
  },

  atleticomg: {
    id: 'atleticomg',
    name: 'Atlético-MG',
    shortName: 'CAM',
    league: 'Brasileirão Série A',
    flag: '🐔⚫',
    stars: 4.5,
    colors: {
      primary: 0x111111,
      secondary: 0xffffff,
      socks: 0xffffff,
      pattern: 'vertical-stripes',
      stripeColor: '#ffffff',
      baseColor: '#111111',
      shortsColor: '#111111'
    },
    roster: [
      { name: 'Everson', number: 22, role: 'GK', x: 50, z: 0, speed: 80, shooting: 20 },
      { name: 'Battaglia', number: 21, role: 'DEF', x: 34, z: 9, speed: 81, shooting: 65 },
      { name: 'G. Arana', number: 13, role: 'DEF', x: 34, z: -9, speed: 87, shooting: 78 },
      { name: 'Otávio', number: 5, role: 'MID', x: 20, z: 8, speed: 83, shooting: 74 },
      { name: 'G. Scarpa', number: 6, role: 'MID', x: 18, z: -8, speed: 85, shooting: 88, isStar: true },
      { name: 'Paulinho', number: 10, role: 'ATT', x: 6, z: -10, speed: 90, shooting: 88, isStar: true },
      { name: 'Hulk', number: 7, role: 'ATT', x: 6, z: 10, speed: 87, shooting: 95, isStar: true }
    ]
  },

  // ===============================
  // UEFA CHAMPIONS LEAGUE
  // ===============================
  realmadrid: {
    id: 'realmadrid',
    name: 'Real Madrid',
    shortName: 'RMA',
    league: 'UEFA Champions League',
    flag: '👑⚪',
    stars: 5,
    colors: {
      primary: 0xffffff,
      secondary: 0xfacc15,
      socks: 0xffffff,
      pattern: 'solid',
      baseColor: '#ffffff',
      shortsColor: '#ffffff'
    },
    roster: [
      { name: 'Courtois', number: 1, role: 'GK', x: -50, z: 0, speed: 82, shooting: 20 },
      { name: 'Éder Militão', number: 3, role: 'DEF', x: -34, z: -9, speed: 86, shooting: 65 },
      { name: 'Rüdiger', number: 22, role: 'DEF', x: -34, z: 9, speed: 85, shooting: 64 },
      { name: 'Valverde', number: 8, role: 'MID', x: -20, z: -8, speed: 91, shooting: 89, isStar: true },
      { name: 'Bellingham', number: 5, role: 'MID', x: -18, z: 8, speed: 85, shooting: 88, isStar: true },
      { name: 'Vini Jr.', number: 7, role: 'ATT', x: -6, z: -10, speed: 96, shooting: 91, isStar: true },
      { name: 'Mbappé', number: 9, role: 'ATT', x: -6, z: 10, speed: 97, shooting: 93, isStar: true }
    ]
  },

  mancity: {
    id: 'mancity',
    name: 'Manchester City',
    shortName: 'MCI',
    league: 'UEFA Champions League',
    flag: '🦈🩵',
    stars: 5,
    colors: {
      primary: 0x67e8f9,
      secondary: 0xffffff,
      socks: 0x67e8f9,
      pattern: 'solid',
      baseColor: '#67e8f9',
      shortsColor: '#ffffff'
    },
    roster: [
      { name: 'Ederson', number: 31, role: 'GK', x: 50, z: 0, speed: 81, shooting: 25 },
      { name: 'Rúben Dias', number: 3, role: 'DEF', x: 34, z: 9, speed: 82, shooting: 62 },
      { name: 'Gvardiol', number: 24, role: 'DEF', x: 34, z: -9, speed: 85, shooting: 76 },
      { name: 'Rodri', number: 16, role: 'MID', x: 20, z: 8, speed: 82, shooting: 88, isStar: true },
      { name: 'De Bruyne', number: 17, role: 'MID', x: 18, z: -8, speed: 84, shooting: 91, isStar: true },
      { name: 'Foden', number: 47, role: 'ATT', x: 6, z: -10, speed: 90, shooting: 89, isStar: true },
      { name: 'Haaland', number: 9, role: 'ATT', x: 6, z: 10, speed: 91, shooting: 96, isStar: true }
    ]
  },

  barcelona: {
    id: 'barcelona',
    name: 'FC Barcelona',
    shortName: 'BAR',
    league: 'UEFA Champions League',
    flag: '🔵🔴',
    stars: 5,
    colors: {
      primary: 0x1e3a8a,
      secondary: 0x991b1b,
      socks: 0x1e3a8a,
      pattern: 'vertical-stripes',
      stripeColor: '#991b1b',
      baseColor: '#1e3a8a',
      shortsColor: '#1e3a8a'
    },
    roster: [
      { name: 'Ter Stegen', number: 1, role: 'GK', x: 50, z: 0, speed: 81, shooting: 20 },
      { name: 'Koundé', number: 23, role: 'DEF', x: 34, z: 9, speed: 85, shooting: 65 },
      { name: 'Cubarsí', number: 2, role: 'DEF', x: 34, z: -9, speed: 82, shooting: 60 },
      { name: 'Pedri', number: 8, role: 'MID', x: 20, z: 8, speed: 86, shooting: 84, isStar: true },
      { name: 'Raphinha', number: 11, role: 'MID', x: 18, z: -8, speed: 92, shooting: 88, isStar: true },
      { name: 'Lamine Yamal', number: 19, role: 'ATT', x: 6, z: -10, speed: 93, shooting: 87, isStar: true },
      { name: 'Lewandowski', number: 9, role: 'ATT', x: 6, z: 10, speed: 84, shooting: 94, isStar: true }
    ]
  },

  bayern: {
    id: 'bayern',
    name: 'Bayern de Munique',
    shortName: 'BAY',
    league: 'UEFA Champions League',
    flag: '🔴⚪',
    stars: 5,
    colors: {
      primary: 0xdc2626,
      secondary: 0xffffff,
      socks: 0xdc2626,
      pattern: 'solid',
      baseColor: '#dc2626',
      shortsColor: '#dc2626'
    },
    roster: [
      { name: 'Neuer', number: 1, role: 'GK', x: 50, z: 0, speed: 80, shooting: 25 },
      { name: 'Upamecano', number: 2, role: 'DEF', x: 34, z: 9, speed: 85, shooting: 58 },
      { name: 'A. Davies', number: 19, role: 'DEF', x: 34, z: -9, speed: 96, shooting: 74 },
      { name: 'Kimmich', number: 6, role: 'MID', x: 20, z: 8, speed: 83, shooting: 86 },
      { name: 'Musiala', number: 42, role: 'MID', x: 18, z: -8, speed: 91, shooting: 88, isStar: true },
      { name: 'Sané', number: 10, role: 'ATT', x: 6, z: -10, speed: 93, shooting: 87 },
      { name: 'Harry Kane', number: 9, role: 'ATT', x: 6, z: 10, speed: 84, shooting: 95, isStar: true }
    ]
  },

  liverpool: {
    id: 'liverpool',
    name: 'Liverpool FC',
    shortName: 'LIV',
    league: 'UEFA Champions League',
    flag: '🔴🦅',
    stars: 5,
    colors: {
      primary: 0xb91c1c,
      secondary: 0xfacc15,
      socks: 0xb91c1c,
      pattern: 'solid',
      baseColor: '#b91c1c',
      shortsColor: '#b91c1c'
    },
    roster: [
      { name: 'Alisson', number: 1, role: 'GK', x: 50, z: 0, speed: 81, shooting: 20 },
      { name: 'Van Dijk', number: 4, role: 'DEF', x: 34, z: 9, speed: 86, shooting: 68 },
      { name: 'Alexander-Arnold', number: 66, role: 'DEF', x: 34, z: -9, speed: 84, shooting: 86 },
      { name: 'Mac Allister', number: 10, role: 'MID', x: 20, z: 8, speed: 85, shooting: 85 },
      { name: 'Szoboszlai', number: 8, role: 'MID', x: 18, z: -8, speed: 87, shooting: 89, isStar: true },
      { name: 'Luis Díaz', number: 7, role: 'ATT', x: 6, z: -10, speed: 93, shooting: 87 },
      { name: 'Mohamed Salah', number: 11, role: 'ATT', x: 6, z: 10, speed: 91, shooting: 93, isStar: true }
    ]
  },

  psg: {
    id: 'psg',
    name: 'Paris Saint-Germain',
    shortName: 'PSG',
    league: 'UEFA Champions League',
    flag: '🔵🔴',
    stars: 4.5,
    colors: {
      primary: 0x0f172a,
      secondary: 0xef4444,
      socks: 0x0f172a,
      pattern: 'vertical-center',
      baseColor: '#0f172a',
      shortsColor: '#0f172a'
    },
    roster: [
      { name: 'Donnarumma', number: 1, role: 'GK', x: 50, z: 0, speed: 80, shooting: 20 },
      { name: 'Marquinhos', number: 5, role: 'DEF', x: 34, z: 9, speed: 83, shooting: 62 },
      { name: 'Hakimi', number: 2, role: 'DEF', x: 34, z: -9, speed: 95, shooting: 80, isStar: true },
      { name: 'Vitinha', number: 17, role: 'MID', x: 20, z: 8, speed: 86, shooting: 83 },
      { name: 'João Neves', number: 87, role: 'MID', x: 18, z: -8, speed: 85, shooting: 80 },
      { name: 'B. Barcola', number: 29, role: 'ATT', x: 6, z: -10, speed: 93, shooting: 85 },
      { name: 'Dembélé', number: 10, role: 'ATT', x: 6, z: 10, speed: 94, shooting: 88, isStar: true }
    ]
  }
};

if (typeof window !== 'undefined') window.TEAMS_DATABASE = TEAMS_DATABASE;
if (typeof module !== 'undefined' && module.exports) module.exports = TEAMS_DATABASE;

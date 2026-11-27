// WORLD FOOTBALL 27 - Ultimate Team & Pack Opening Engine
// Animação espetacular de abertura de pacotes ouro raro, revelação de cartas e montagem de elenco

const ULTIMATE_PLAYERS_DB = [
  {
    name: 'Vini Jr.',
    rating: 91,
    pos: 'PTE',
    nation: '🇧🇷 Brasil',
    club: 'Real Madrid',
    stats: { PAC: 96, SHO: 87, PAS: 83, DRI: 93, DEF: 36, PHY: 72 },
    tier: 'ouro-raro',
    color: '#eab308'
  },
  {
    name: 'Kylian Mbappé',
    rating: 92,
    pos: 'ATA',
    nation: '🇫🇷 França',
    club: 'Real Madrid',
    stats: { PAC: 97, SHO: 91, PAS: 82, DRI: 92, DEF: 36, PHY: 78 },
    tier: 'ouro-raro',
    color: '#eab308'
  },
  {
    name: 'Erling Haaland',
    rating: 91,
    pos: 'ATA',
    nation: '🇳🇴 Noruega',
    club: 'Manchester City',
    stats: { PAC: 89, SHO: 93, PAS: 70, DRI: 81, DEF: 45, PHY: 88 },
    tier: 'ouro-raro',
    color: '#eab308'
  },
  {
    name: 'Jude Bellingham',
    rating: 90,
    pos: 'MEI',
    nation: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra',
    club: 'Real Madrid',
    stats: { PAC: 80, SHO: 87, PAS: 85, DRI: 90, DEF: 78, PHY: 83 },
    tier: 'ouro-raro',
    color: '#eab308'
  },
  {
    name: 'Lionel Messi',
    rating: 90,
    pos: 'PD',
    nation: '🇦🇷 Argentina',
    club: 'Inter Miami',
    stats: { PAC: 79, SHO: 89, PAS: 92, DRI: 93, DEF: 33, PHY: 64 },
    tier: 'especial',
    color: '#06b6d4'
  },
  {
    name: 'Cristiano Ronaldo',
    rating: 88,
    pos: 'ATA',
    nation: '🇵🇹 Portugal',
    club: 'Al Nassr',
    stats: { PAC: 81, SHO: 90, PAS: 78, DRI: 84, DEF: 34, PHY: 76 },
    tier: 'especial',
    color: '#06b6d4'
  },
  {
    name: 'Neymar Jr',
    rating: 89,
    pos: 'PE',
    nation: '🇧🇷 Brasil',
    club: 'Al Hilal',
    stats: { PAC: 86, SHO: 84, PAS: 87, DRI: 93, DEF: 37, PHY: 62 },
    tier: 'especial',
    color: '#06b6d4'
  },
  {
    name: 'Pelé (Ícone)',
    rating: 98,
    pos: 'MEI',
    nation: '🇧🇷 Brasil',
    club: 'Santos FC / Ícone',
    stats: { PAC: 95, SHO: 96, PAS: 93, DRI: 96, DEF: 60, PHY: 76 },
    tier: 'icone',
    color: '#f59e0b'
  },
  {
    name: 'Ronaldo Fenômeno (Ícone)',
    rating: 96,
    pos: 'ATA',
    nation: '🇧🇷 Brasil',
    club: 'Brasil / Ícone',
    stats: { PAC: 97, SHO: 95, PAS: 81, DRI: 95, DEF: 45, PHY: 80 },
    tier: 'icone',
    color: '#f59e0b'
  }
];

class UltimatePackManager {
  constructor() {
    this.myCollection = [];
    this.isOpening = false;
  }

  openPack(packType = 'ouro') {
    if (this.isOpening) return;
    this.isOpening = true;

    if (window.AudioManager) {
      window.AudioManager.playUI();
    }

    const overlay = document.getElementById('pack-opening-modal');
    const packBox = document.getElementById('pack-box-3d');
    const cardReveal = document.getElementById('card-reveal-container');

    if (!overlay || !packBox || !cardReveal) return;

    overlay.style.display = 'flex';
    cardReveal.style.display = 'none';
    packBox.style.display = 'block';
    packBox.className = 'pack-box shaking';

    // Seleciona um jogador aleatório da lista (com maior chance de ícone em pacotes especiais)
    let selectedPlayer;
    if (packType === 'icone') {
      const icons = ULTIMATE_PLAYERS_DB.filter(p => p.tier === 'icone');
      selectedPlayer = icons[Math.floor(Math.random() * icons.length)];
    } else {
      selectedPlayer = ULTIMATE_PLAYERS_DB[Math.floor(Math.random() * ULTIMATE_PLAYERS_DB.length)];
    }

    // Após 2 segundos de suspense, explode o pacote e revela a carta!
    setTimeout(() => {
      packBox.className = 'pack-box exploding';

      if (window.AudioManager) {
        window.AudioManager.playGoalCheer();
      }

      setTimeout(() => {
        packBox.style.display = 'none';
        this.renderCard(selectedPlayer);
        cardReveal.style.display = 'flex';
        cardReveal.className = 'card-reveal-container animate-in';
        this.myCollection.push(selectedPlayer);
        this.isOpening = false;
      }, 600);
    }, 2000);
  }

  renderCard(player) {
    const card = document.getElementById('opened-player-card');
    if (!card) return;

    card.innerHTML = `
      <div class="card-inner ${player.tier}">
        <div class="card-header">
          <div class="rating-box">
            <span class="card-rating">${player.rating}</span>
            <span class="card-pos">${player.pos}</span>
            <span class="card-flag">${player.nation.split(' ')[0]}</span>
          </div>
          <div class="player-avatar-placeholder">
            <div class="jersey-icon">⚽</div>
          </div>
        </div>
        <div class="card-name">${player.name.toUpperCase()}</div>
        <div class="card-club">${player.club}</div>
        <div class="card-stats-grid">
          <div><span>${player.stats.PAC}</span> PAC</div>
          <div><span>${player.stats.DRI}</span> DRI</div>
          <div><span>${player.stats.SHO}</span> SHO</div>
          <div><span>${player.stats.DEF}</span> DEF</div>
          <div><span>${player.stats.PAS}</span> PAS</div>
          <div><span>${player.stats.PHY}</span> PHY</div>
        </div>
      </div>
    `;
  }

  closeModal() {
    const overlay = document.getElementById('pack-opening-modal');
    if (overlay) overlay.style.display = 'none';
    this.isOpening = false;
  }
}

window.PackManager = new UltimatePackManager();

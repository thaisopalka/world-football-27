// SOCCER STARS 2027 - Cliente WebSocket Multiplayer (2 Celulares Android no Wi-Fi ou Online)

(function (globalScope) {
  class NetworkManager {
    constructor() {
      this.ws = null;
      this.connected = false;
      this.role = null; // 'host' (Player 1) | 'guest' (Player 2) | null (Offline 1P)
      this.roomCode = null;
      this.peerInfo = null;
      this.remoteInput = {
        moveX: 0,
        moveY: 0,
        sprint: false,
        shootPower: 0,
        powerShotPower: 0,
        pass: false,
        through: false,
        dribble: false,
        protect: false,
        dividida: false,
        slideTackle: false,
        pressure: false,
        intercept: false,
        switchPlayer: false
      };
      this.listeners = {};
      this.lastSendTime = 0;
    }

    on(event, fn) {
      if (!this.listeners[event]) this.listeners[event] = [];
      this.listeners[event].push(fn);
    }

    emit(event, payload) {
      (this.listeners[event] || []).forEach(fn => fn(payload));
    }

    connect() {
      if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
      if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}`;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.connected = true;
        this.emit('connected', true);
        this.listRooms();
      };

      this.ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          this.handleMessage(msg);
        } catch (e) { /* ignora */ }
      };

      this.ws.onclose = () => {
        this.connected = false;
        this.emit('disconnected', true);
      };
    }

    send(obj) {
      if (!this.ws || this.ws.readyState !== 1) return;
      this.ws.send(JSON.stringify(obj));
    }

    listRooms() {
      this.send({ type: 'list_rooms' });
    }

    createRoom({ code, name, team, mode = 'versus', league = 'champions' }) {
      this.connect();
      const sendReq = () => this.send({ type: 'create_room', code, name, team, mode, league });
      if (this.connected) sendReq();
      else setTimeout(sendReq, 350);
    }

    joinRoom({ code, name, team }) {
      this.connect();
      const sendReq = () => this.send({ type: 'join_room', code, name, team });
      if (this.connected) sendReq();
      else setTimeout(sendReq, 350);
    }

    sendInput(inputObj) {
      if (this.role !== 'guest') return;
      this.send({ type: 'input_sync', input: inputObj });
    }

    sendState(stateObj) {
      if (this.role !== 'host') return;
      const now = performance.now();
      if (now - this.lastSendTime < 33) return; // ~30Hz suave
      this.lastSendTime = now;
      this.send({ type: 'state_sync', state: stateObj });
    }

    sendMatchStart(homeTeam, awayTeam, isKnockout = false) {
      if (this.role !== 'host') return;
      this.send({ type: 'match_start', homeTeam, awayTeam, isKnockout });
    }

    sendTournamentSync(data) {
      this.send({ type: 'tournament_sync', data });
    }

    sendEmote(from, emote) {
      this.send({ type: 'chat_emote', from, emote });
    }

    handleMessage(msg) {
      switch (msg.type) {
        case 'rooms_list':
          this.emit('rooms_list', msg.rooms);
          break;
        case 'room_created':
          this.role = 'host';
          this.roomCode = msg.code;
          this.emit('room_created', msg);
          break;
        case 'room_joined':
          this.role = 'guest';
          this.roomCode = msg.code;
          this.peerInfo = msg.hostInfo;
          this.emit('room_joined', msg);
          break;
        case 'player_joined':
          this.peerInfo = msg.guestInfo;
          this.emit('player_joined', msg);
          break;
        case 'remote_input':
          if (msg.input) {
            this.remoteInput = { ...this.remoteInput, ...msg.input };
            // Preserva pulsos até serem consumidos
            if (msg.input.shootPower > 0) this.remoteInput.shootPower = msg.input.shootPower;
            if (msg.input.powerShotPower > 0) this.remoteInput.powerShotPower = msg.input.powerShotPower;
            if (msg.input.pass) this.remoteInput.pass = true;
            if (msg.input.through) this.remoteInput.through = true;
            if (msg.input.dribble) this.remoteInput.dribble = true;
            if (msg.input.dividida) this.remoteInput.dividida = true;
            if (msg.input.slideTackle) this.remoteInput.slideTackle = true;
            if (msg.input.switchPlayer) this.remoteInput.switchPlayer = true;
          }
          break;
        case 'remote_state':
          this.emit('remote_state', msg.state);
          break;
        case 'match_start':
          this.emit('match_start', msg);
          break;
        case 'tournament_sync':
          this.emit('tournament_sync', msg.data);
          break;
        case 'chat_emote':
          this.emit('chat_emote', msg);
          break;
        case 'peer_left':
          this.peerInfo = null;
          this.emit('peer_left', msg);
          break;
        case 'error':
          this.emit('error', msg);
          break;
      }
    }

    consumeRemoteActions() {
      const r = this.remoteInput;
      const out = { ...r };
      r.shootPower = 0;
      r.powerShotPower = 0;
      r.pass = false;
      r.through = false;
      r.dribble = false;
      r.dividida = false;
      r.slideTackle = false;
      r.switchPlayer = false;
      return out;
    }

    leave() {
      this.role = null;
      this.roomCode = null;
      this.peerInfo = null;
      if (this.ws) {
        try { this.ws.close(); } catch (e) {}
        this.ws = null;
      }
      this.connected = false;
    }
  }

  if (typeof window !== 'undefined') window.NetworkManager = new NetworkManager();
  if (typeof module !== 'undefined' && module.exports) module.exports = NetworkManager;
})(typeof window !== 'undefined' ? window : globalThis);

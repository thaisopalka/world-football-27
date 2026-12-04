const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg'
};

function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  return addresses;
}

// ====================================================
// SERVIDOR WEBSOCKET RFC 6455 NATIVO (ZERO DEPENDÊNCIAS)
// Permite jogar Player 1 vs Player 2 em 2 celulares Android no Wi-Fi ou Online!
// ====================================================
const rooms = new Map(); // roomCode => { code, hostSocket, guestSocket, hostInfo, guestInfo, league, mode }

function encodeWSFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, payload]);
}

function sendWS(socket, obj) {
  if (!socket || socket.destroyed || !socket.writable) return;
  try {
    socket.write(encodeWSFrame(JSON.stringify(obj)));
  } catch (e) {
    // Ignora socket fechado
  }
}

function parseWSFrames(socket, onMessage) {
  let buffer = Buffer.alloc(0);

  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length >= 2) {
      const firstByte = buffer[0];
      const secondByte = buffer[1];
      const opcode = firstByte & 0x0f;
      const isMasked = (secondByte & 0x80) !== 0;
      let payloadLen = secondByte & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < 4) return;
        payloadLen = buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buffer.length < 10) return;
        payloadLen = Number(buffer.readBigUInt64BE(2));
        offset = 10;
      }

      const maskSize = isMasked ? 4 : 0;
      if (buffer.length < offset + maskSize + payloadLen) return;

      let payload = buffer.slice(offset + maskSize, offset + maskSize + payloadLen);
      if (isMasked) {
        const mask = buffer.slice(offset, offset + 4);
        const decoded = Buffer.alloc(payloadLen);
        for (let i = 0; i < payloadLen; i++) {
          decoded[i] = payload[i] ^ mask[i % 4];
        }
        payload = decoded;
      }

      buffer = buffer.slice(offset + maskSize + payloadLen);

      if (opcode === 0x8) {
        socket.end();
        return;
      }
      if (opcode === 0x9) {
        // Pong frame
        const pong = Buffer.from([0x8a, 0x00]);
        socket.write(pong);
        continue;
      }
      if (opcode === 0x1) {
        try {
          const msg = JSON.parse(payload.toString('utf8'));
          onMessage(msg);
        } catch (e) {
          // JSON inválido ignorado
        }
      }
    }
  });
}

function getPublicRooms() {
  const list = [];
  for (const [code, r] of rooms.entries()) {
    list.push({
      code,
      hostName: r.hostInfo?.name || 'Player 1',
      hostTeam: r.hostInfo?.team || 'flamengo',
      mode: r.mode || 'versus',
      league: r.league || 'champions',
      hasGuest: !!r.guestSocket
    });
  }
  return list;
}

const server = http.createServer((req, res) => {
  const cleanUrl = req.url.split('?')[0];

  if (cleanUrl === '/api/info') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({
      game: 'Soccer Stars 2027',
      port: PORT,
      wifiUrls: getLocalIPs().map(ip => `http://${ip}:${PORT}`),
      rooms: getPublicRooms()
    }));
    return;
  }

  let reqPath = decodeURI(cleanUrl);
  if (reqPath === '/') reqPath = '/index.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, reqPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.statusCode = 403;
    res.end('Acesso Negado');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end('<h1>404 - Arquivo Não Encontrado</h1>');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-cache');
    fs.createReadStream(filePath).pipe(res);
  });
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }

  const acceptKey = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  const headers = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${acceptKey}`,
    '\r\n'
  ];
  socket.write(headers.join('\r\n'));

  let currentRoom = null;
  let role = null; // 'host' | 'guest'

  parseWSFrames(socket, (msg) => {
    switch (msg.type) {
      case 'list_rooms': {
        sendWS(socket, { type: 'rooms_list', rooms: getPublicRooms() });
        break;
      }

      case 'create_room': {
        const code = msg.code || String(Math.floor(1000 + Math.random() * 9000));
        const room = {
          code,
          hostSocket: socket,
          guestSocket: null,
          hostInfo: { name: msg.name || 'Player 1', team: msg.team || 'flamengo' },
          guestInfo: null,
          mode: msg.mode || 'versus',
          league: msg.league || 'champions'
        };
        rooms.set(code, room);
        currentRoom = room;
        role = 'host';
        sendWS(socket, { type: 'room_created', code, role: 'host', rooms: getPublicRooms() });
        break;
      }

      case 'join_room': {
        const room = rooms.get(String(msg.code));
        if (!room) {
          sendWS(socket, { type: 'error', message: 'Sala não encontrada! Confira o código.' });
          return;
        }
        if (room.guestSocket && !room.guestSocket.destroyed) {
          sendWS(socket, { type: 'error', message: 'Esta sala já tem 2 jogadores!' });
          return;
        }
        room.guestSocket = socket;
        room.guestInfo = { name: msg.name || 'Player 2', team: msg.team || 'realmadrid' };
        currentRoom = room;
        role = 'guest';

        sendWS(socket, {
          type: 'room_joined',
          code: room.code,
          role: 'guest',
          hostInfo: room.hostInfo,
          guestInfo: room.guestInfo,
          mode: room.mode,
          league: room.league
        });
        sendWS(room.hostSocket, {
          type: 'player_joined',
          guestInfo: room.guestInfo,
          code: room.code
        });
        break;
      }

      case 'input_sync': {
        if (currentRoom && role === 'guest' && currentRoom.hostSocket) {
          sendWS(currentRoom.hostSocket, { type: 'remote_input', input: msg.input });
        }
        break;
      }

      case 'state_sync': {
        if (currentRoom && role === 'host' && currentRoom.guestSocket) {
          sendWS(currentRoom.guestSocket, { type: 'remote_state', state: msg.state });
        }
        break;
      }

      case 'tournament_sync': {
        if (currentRoom) {
          const target = role === 'host' ? currentRoom.guestSocket : currentRoom.hostSocket;
          sendWS(target, { type: 'tournament_sync', data: msg.data });
        }
        break;
      }

      case 'match_start': {
        if (currentRoom && role === 'host' && currentRoom.guestSocket) {
          sendWS(currentRoom.guestSocket, {
            type: 'match_start',
            homeTeam: msg.homeTeam,
            awayTeam: msg.awayTeam,
            isKnockout: !!msg.isKnockout
          });
        }
        break;
      }

      case 'chat_emote': {
        if (currentRoom) {
          const target = role === 'host' ? currentRoom.guestSocket : currentRoom.hostSocket;
          sendWS(target, { type: 'chat_emote', from: msg.from, emote: msg.emote });
        }
        break;
      }
    }
  });

  socket.on('close', () => {
    if (!currentRoom) return;
    if (role === 'host') {
      if (currentRoom.guestSocket) {
        sendWS(currentRoom.guestSocket, { type: 'peer_left', message: 'Player 1 saiu da sala.' });
      }
      rooms.delete(currentRoom.code);
    } else if (role === 'guest') {
      currentRoom.guestSocket = null;
      currentRoom.guestInfo = null;
      if (currentRoom.hostSocket) {
        sendWS(currentRoom.hostSocket, { type: 'peer_left', message: 'Player 2 desconectou.' });
      }
    }
  });

  socket.on('error', () => {});
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    const ips = getLocalIPs();
    console.log('====================================================');
    console.log('⚽ 🎮  SOCCER STARS 2027 - SERVIDOR ONLINE & WIFI  🎮 ⚽');
    console.log('====================================================');
    console.log(`💻 NO SEU COMPUTADOR (PC):`);
    console.log(`   👉 http://localhost:${PORT}`);
    console.log('');
    if (ips.length > 0) {
      console.log(`📱 NOS 2 CELULARES ANDROID (Mesmo Wi-Fi):`);
      ips.forEach(ip => {
        console.log(`   👉 http://${ip}:${PORT}`);
      });
    } else {
      console.log(`📱 NO CELULAR: Conecte os celulares e o PC na mesma rede Wi-Fi.`);
    }
    console.log('====================================================');
  });
}

module.exports = { server, rooms };

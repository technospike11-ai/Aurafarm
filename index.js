const mineflayer = require('mineflayer');
const http = require('http');

const PORT = process.env.PORT || 3000;

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot is Online!');
}).listen(PORT);

setInterval(() => {
  http.get(`http://localhost:${PORT}`, () => {}).on('error', () => {});
}, 4 * 60 * 1000);

process.on('uncaughtException', (err) => console.log('Uncaught:', err.message));
process.on('unhandledRejection', (err) => console.log('Rejection:', err));

const BOT_CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '1.20.4', // 1.20.4 ViaBackwards ke saath sabse clean chalta hai
  auth: 'offline',
  checkTimeoutInterval: 180 * 1000
};

let currentBot = null;
let actionInterval = null;
let keepAliveInterval = null;
let watchdogInterval = null;
let isReconnecting = false;
let lastPacketTime = Date.now();

function scheduleReconnect(reason, delay = 15000) {
  if (isReconnecting) return;
  isReconnecting = true;
  console.log(`Reconnecting in ${delay / 1000}s... Reason: ${reason}`);

  clearInterval(actionInterval);
  clearInterval(keepAliveInterval);
  clearInterval(watchdogInterval);

  if (currentBot) {
    try { currentBot.end(); } catch (e) {}
    currentBot = null;
  }

  setTimeout(() => {
    isReconnecting = false;
    createBot();
  }, delay);
}

function createBot() {
  console.log('Connecting to SpicySMP12.aternos.me:44361...');
  const bot = mineflayer.createBot(BOT_CONFIG);
  currentBot = bot;
  bot.physicsEnabled = false;
  lastPacketTime = Date.now();

  // PACKET GUARD: Kisi bhi invalid / NaN movement packet ko server tak jaane se rokega
  const originalWrite = bot._client.write.bind(bot._client);
  bot._client.write = (name, params) => {
    if (name === 'position' || name === 'position_look' || name === 'look') {
      if (
        (params.x !== undefined && !Number.isFinite(params.x)) ||
        (params.y !== undefined && !Number.isFinite(params.y)) ||
        (params.z !== undefined && !Number.isFinite(params.z)) ||
        (params.yaw !== undefined && !Number.isFinite(params.yaw)) ||
        (params.pitch !== undefined && !Number.isFinite(params.pitch))
      ) {
        return; // Invalid packet drop kar dega, kick kabhi nahi hoga!
      }
    }
    return originalWrite(name, params);
  };

  bot._client.on('packet', () => {
    lastPacketTime = Date.now();
  });

  bot.once('spawn', () => {
    bot.physicsEnabled = false; // Physics strictly OFF
    console.log('SpicyAFK spawned successfully!');
    lastPacketTime = Date.now();

    // 4 second baad /god on karega
    setTimeout(() => {
      if (bot.entity) bot.chat('/god');
    }, 4000);

    // Har 5 second mein arm swing keep-alive
    keepAliveInterval = setInterval(() => {
      if (bot.entity) bot.swingArm('right');
    }, 5000);

    // Har 12 second mein safe look movement
    actionInterval = setInterval(() => {
      if (!bot.entity) return;
      const yaw = (Math.random() - 0.5) * Math.PI * 2;
      bot.look(yaw, 0, true);
    }, 12000);

    // 60 second tak koi packet na aaye toh reconnect
    watchdogInterval = setInterval(() => {
      if (Date.now() - lastPacketTime > 60000) {
        scheduleReconnect('Watchdog timeout', 15000);
      }
    }, 15000);
  });

  bot.on('death', () => {
    setTimeout(() => {
      if (bot) bot.respawn();
    }, 1000);
  });

  bot.on('kicked', (reason) => {
    console.log('Kicked:', reason);
    scheduleReconnect('Kicked', 15000);
  });

  bot.on('error', (err) => {
    console.log('Bot Error:', err.message);
    scheduleReconnect(err.message, 15000);
  });

  bot.on('end', (reason) => {
    scheduleReconnect(`End: ${reason}`, 15000);
  });
}

createBot();

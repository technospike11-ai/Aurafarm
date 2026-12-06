const mineflayer = require('mineflayer');
const http = require('http');

const PORT = process.env.PORT || 3000;

// Railway container ko sleep hone se bachane ke liye HTTP server
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot is Online 24/7!');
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
  version: '1.21.4',
  auth: 'offline',
  physicsEnabled: false,
  checkTimeoutInterval: 180 * 1000
};

let currentBot = null;
let swingInterval = null;
let watchdogInterval = null;
let isReconnecting = false;
let lastPacketTime = Date.now();

function scheduleReconnect(reason, delay = 65000) {
  if (isReconnecting) return;
  isReconnecting = true;
  console.log(`Reconnecting in ${delay / 1000}s... Reason: ${reason}`);

  clearInterval(swingInterval);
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
  console.log('Connecting SpicyAFK to SpicySMP12.aternos.me:44361...');
  const bot = mineflayer.createBot(BOT_CONFIG);
  currentBot = bot;
  lastPacketTime = Date.now();

  // Movement aur look packets block taaki Invalid move player packet kick na ho
  const origWrite = bot._client.write.bind(bot._client);
  bot._client.write = (name, params) => {
    if (name.includes('position') || name.includes('look')) return;
    return origWrite(name, params);
  };

  bot._client.on('packet', () => {
    lastPacketTime = Date.now();
  });

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned and swinging arm to bypass idle kick!');
    lastPacketTime = Date.now();

    // 3 second baad God Mode on karega
    setTimeout(() => {
      if (bot.entity) bot.chat('/god');
    }, 3000);

    // Har 20 second mein arm swing karega (30-min idle timer reset karne ke liye)
    swingInterval = setInterval(() => {
      if (bot.entity) bot.swingArm('right');
    }, 20000);

    // 60 second tak koi packet na aaye toh force reconnect
    watchdogInterval = setInterval(() => {
      if (Date.now() - lastPacketTime > 60000) {
        scheduleReconnect('Watchdog timeout', 65000);
      }
    }, 15000);
  });

  bot.on('death', () => {
    console.log('SpicyAFK died! Respawning...');
    setTimeout(() => {
      if (bot) bot.respawn();
    }, 1000);
  });

  bot.on('kicked', (reason) => {
    console.log('Kicked:', reason);
    scheduleReconnect(`Kicked: ${reason}`, 65000);
  });

  bot.on('error', (err) => {
    console.log('Bot Error:', err.message);
    scheduleReconnect(`Error: ${err.message}`, 65000);
  });

  bot.on('end', (reason) => {
    scheduleReconnect(`End: ${reason}`, 65000);
  });
}

createBot();

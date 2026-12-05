const mineflayer = require('mineflayer');

const config = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: false
};

const botPassword = process.env.BOT_PASSWORD;

let bot = null;
let reconnectTimer = null;
let reconnecting = false;

function createBot() {
  if (reconnecting) return;
  reconnecting = true;

  console.log('[+] Connecting to SpicySMP...');

  try {
    bot = mineflayer.createBot(config);
  } catch (err) {
    console.error('[Create Error]', err.stack || err.message);
    scheduleReconnect();
    return;
  }

  bot.once('login', () => {
    console.log('[+] Bot login successful');
  });

  bot.once('spawn', () => {
    reconnecting = false;
    console.log(`[+] ${config.username} spawned!`);

    if (!botPassword) {
      console.log('[!] BOT_PASSWORD variable missing!');
      return;
    }

    setTimeout(() => {
      if (!bot || !bot.entity) return;

      try {
        bot.chat(`/login ${botPassword}`);
        console.log('[+] Login command sent');
      } catch (err) {
        console.error('[Login Error]', err.message);
      }
    }, 3000);
  });

  bot.on('kicked', reason => {
    console.log('[KICKED]', JSON.stringify(reason));
  });

  bot.on('error', err => {
    console.error('[BOT ERROR]', err.stack || err.message);
  });

  bot.once('end', reason => {
    console.log('[DISCONNECTED]', reason);
    reconnecting = false;
    scheduleReconnect();
  });

  bot.on('death', () => {
    console.log('[!] Bot died');
  });
}

function scheduleReconnect() {
  if (reconnectTimer) return;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    createBot();
  }, 15000);

  console.log('[+] Reconnecting in 15 seconds...');
}

process.on('uncaughtException', err => {
  console.error('[UNCAUGHT EXCEPTION]', err.stack || err.message);
});

process.on('unhandledRejection', err => {
  console.error('[UNHANDLED REJECTION]', err);
});

createBot();

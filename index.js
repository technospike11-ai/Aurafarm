
const mineflayer = require('@wp2508/mineflayer');

const CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '26.3'
};

const PASSWORD = process.env.BOT_PASSWORD;
const REGISTER = process.env.AUTHME_REGISTER === 'true';

const RECONNECT_DELAY = 20000;

let bot = null;
let reconnectTimer = null;
let reconnecting = false;
let stopping = false;
let authSent = false;

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

function sendAuth() {
  if (!bot || !bot.entity || authSent || stopping) return;

  if (!PASSWORD) {
    log('[AUTH ERROR] BOT_PASSWORD variable missing!');
    return;
  }

  authSent = true;

  setTimeout(() => {
    if (!bot || !bot.entity || stopping) return;

    try {
      const command = REGISTER
        ? `/register ${PASSWORD} ${PASSWORD}`
        : `/login ${PASSWORD}`;

      bot.chat(command);
      log('[AUTH] Authentication command sent!');
    } catch (err) {
      authSent = false;
      log('[AUTH ERROR]', err.stack || err.message);
    }
  }, 2000);
}

function scheduleReconnect() {
  if (stopping || reconnectTimer) return;

  reconnecting = true;

  log('[RECONNECT] Trying again in 20 seconds...');

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    createBot();
  }, RECONNECT_DELAY);
}

function createBot() {
  if (stopping) return;

  authSent = false;
  log('[CONNECT] Connecting to SpicySMP...');

  try {
    bot = mineflayer.createBot(CONFIG);
  } catch (err) {
    log('[CREATE ERROR]', err.stack || err.message);
    scheduleReconnect();
    return;
  }

  bot.once('login', () => {
    log('[LOGIN] Minecraft connection established');
  });

  bot.once('spawn', () => {
    reconnecting = false;
    log('[SPAWN] SpicyAFK joined the world!');
    sendAuth();
  });

  // Server messages
  bot.on('messagestr', (message) => {
    const msg = String(message);
    log('[SERVER]', msg);

    const lower = msg.toLowerCase();

    if (
      lower.includes('/login') ||
      lower.includes('please login') ||
      lower.includes('log in')
    ) {
      sendAuth();
    }

    if (
      lower.includes('/register') ||
      lower.includes('please register')
    ) {
      if (REGISTER) sendAuth();
    }
  });

  bot.on('kicked', reason => {
    log('[KICKED]', JSON.stringify(reason));
  });

  bot.on('error', err => {
    log('[BOT ERROR]', err.stack || err.message);
  });

  bot.once('end', reason => {
    log('[DISCONNECTED]', reason || 'Connection closed');

    bot = null;
    authSent = false;

    scheduleReconnect();
  });

  bot.on('death', () => {
    log('[DEATH] SpicyAFK died');
  });
}

// Fatal error logging
process.on('uncaughtException', err => {
  log('[FATAL ERROR]', err.stack || err.message);

  stopping = true;

  if (reconnectTimer) clearTimeout(reconnectTimer);

  try {
    if (bot) bot.quit('Fatal application error');
  } catch (_) {}

  setTimeout(() => process.exit(1), 1000);
});

process.on('unhandledRejection', reason => {
  log('[UNHANDLED REJECTION]', reason);
});

process.on('SIGTERM', () => {
  stopping = true;

  if (reconnectTimer) clearTimeout(reconnectTimer);

  if (bot) bot.quit('Service stopping');

  setTimeout(() => process.exit(0), 1000);
});

process.on('SIGINT', () => {
  stopping = true;

  if (reconnectTimer) clearTimeout(reconnectTimer);

  if (bot) bot.quit('Service stopped');

  setTimeout(() => process.exit(0), 1000);
});

log('[SYSTEM] SpicyAFK starting...');
createBot();
